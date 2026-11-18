"""Adaptador de PayPal Orders v2 (REST). Todos los logs llevan el prefijo [PayPal]."""
from __future__ import annotations

import json
import logging
import threading
import time
from typing import Mapping, Optional

import httpx

from app.domain.errores import PagoRechazado
from app.domain.ports.servicios import COMPLETADO, FALLIDO, REEMBOLSADO, EventoPago, ResultadoCaptura

log = logging.getLogger("sumar.paypal")

_TIPOS = {
    "PAYMENT.CAPTURE.COMPLETED": COMPLETADO,
    "PAYMENT.CAPTURE.DENIED": FALLIDO,
    "PAYMENT.CAPTURE.DECLINED": FALLIDO,
    "PAYMENT.CAPTURE.REFUNDED": REEMBOLSADO,
    "PAYMENT.CAPTURE.REVERSED": REEMBOLSADO,
}


def a_centavos(valor: str) -> int:
    entero, _, dec = valor.partition(".")
    return int(entero) * 100 + int((dec + "00")[:2])


def a_texto(centavos: int) -> str:
    return f"{centavos // 100}.{centavos % 100:02d}"


class PayPalREST:
    def __init__(self, base: str, client_id: str, secret: str, webhook_id: str, cliente: Optional[httpx.Client] = None):
        self.base, self.client_id, self.secret, self.webhook_id = base, client_id, secret, webhook_id
        self.http = cliente or httpx.Client(timeout=20)
        self._token: Optional[str] = None
        self._vence = 0.0
        self._candado = threading.Lock()

    def _token_acceso(self) -> str:
        with self._candado:
            if self._token and time.time() < self._vence - 60:
                return self._token
            r = self.http.post(f"{self.base}/v1/oauth2/token", data={"grant_type": "client_credentials"},
                               auth=(self.client_id, self.secret))
            if r.status_code != 200:
                log.error("[PayPal] No se obtuvo token: %s", r.status_code)
                raise PagoRechazado("PayPal no está disponible")
            d = r.json()
            self._token, self._vence = d["access_token"], time.time() + int(d.get("expires_in", 300))
            return self._token

    def _enc(self, extra: Optional[dict] = None) -> dict:
        e = {"Authorization": f"Bearer {self._token_acceso()}", "Content-Type": "application/json"}
        e.update(extra or {})
        return e

    def crear_orden(self, folio: str, monto_centavos: int, moneda: str) -> str:
        cuerpo = {
            "intent": "CAPTURE",
            "purchase_units": [{
                "reference_id": folio,
                "custom_id": folio,
                "description": f"Pedido {folio} Sumar Herbal",
                "amount": {"currency_code": moneda, "value": a_texto(monto_centavos)},
            }],
            "payment_source": {"paypal": {"experience_context": {
                "brand_name": "Sumar Herbal", "locale": "es-MX", "shipping_preference": "NO_SHIPPING",
                "user_action": "PAY_NOW"}}},
        }
        r = self.http.post(f"{self.base}/v2/checkout/orders", json=cuerpo,
                           headers=self._enc({"PayPal-Request-Id": f"crear-{folio}-{monto_centavos}-{int(time.time())}"}))
        if r.status_code not in (200, 201):
            log.error("[PayPal] Error al crear orden de %s: %s %s", folio, r.status_code, r.text[:300])
            raise PagoRechazado("No se pudo iniciar el pago con PayPal")
        paypal_id = r.json()["id"]
        log.info("[PayPal] Orden creada %s para %s por %s %s", paypal_id, folio, a_texto(monto_centavos), moneda)
        return paypal_id

    def _resultado(self, d: dict) -> ResultadoCaptura:
        try:
            cap = d["purchase_units"][0]["payments"]["captures"][0]
        except (KeyError, IndexError):
            return ResultadoCaptura(False, 0, "", None, d.get("status", "SIN_CAPTURA"))
        return ResultadoCaptura(
            completada=d.get("status") == "COMPLETED" and cap.get("status") == "COMPLETED",
            monto_centavos=a_centavos(cap["amount"]["value"]),
            moneda=cap["amount"]["currency_code"],
            captura_id=cap.get("id"),
            estado_proveedor=cap.get("status", ""),
        )

    def capturar(self, paypal_orden_id: str) -> ResultadoCaptura:
        r = self.http.post(f"{self.base}/v2/checkout/orders/{paypal_orden_id}/capture",
                           headers=self._enc({"PayPal-Request-Id": f"capturar-{paypal_orden_id}", "Prefer": "return=representation"}))
        if r.status_code == 422 and "ORDER_ALREADY_CAPTURED" in r.text:
            log.info("[PayPal] %s ya estaba capturada; se consulta su estado", paypal_orden_id)
            r = self.http.get(f"{self.base}/v2/checkout/orders/{paypal_orden_id}", headers=self._enc())
        if r.status_code not in (200, 201):
            log.error("[PayPal] Error al capturar %s: %s %s", paypal_orden_id, r.status_code, r.text[:300])
            return ResultadoCaptura(False, 0, "", None, f"HTTP {r.status_code}")
        res = self._resultado(r.json())
        log.info("[PayPal] Captura %s: %s %s %s", paypal_orden_id, res.estado_proveedor, a_texto(res.monto_centavos), res.moneda)
        return res

    def leer_webhook(self, encabezados: Mapping[str, str], cuerpo: bytes) -> Optional[EventoPago]:
        if not self.webhook_id:
            log.error("[PayPal] Webhook recibido sin PAYPAL_WEBHOOK_ID configurado")
            return None
        e = {k.lower(): v for k, v in encabezados.items()}
        evento = json.loads(cuerpo)
        verificacion = {
            "auth_algo": e.get("paypal-auth-algo"),
            "cert_url": e.get("paypal-cert-url"),
            "transmission_id": e.get("paypal-transmission-id"),
            "transmission_sig": e.get("paypal-transmission-sig"),
            "transmission_time": e.get("paypal-transmission-time"),
            "webhook_id": self.webhook_id,
            "webhook_event": evento,
        }
        r = self.http.post(f"{self.base}/v1/notifications/verify-webhook-signature", json=verificacion, headers=self._enc())
        if r.status_code != 200 or r.json().get("verification_status") != "SUCCESS":
            log.warning("[PayPal] Firma de webhook no válida (%s)", r.status_code)
            return None
        tipo = _TIPOS.get(evento.get("event_type", ""))
        if tipo is None:
            log.info("[PayPal] Webhook %s ignorado", evento.get("event_type"))
            return None
        recurso = evento.get("resource", {})
        orden_id = (recurso.get("supplementary_data", {}).get("related_ids", {}).get("order_id"))
        monto = recurso.get("amount") or {}
        log.info("[PayPal] Webhook %s de la orden %s", evento.get("event_type"), orden_id)
        return EventoPago(
            evento_id=evento["id"], tipo=tipo, referencia=orden_id,
            monto_centavos=a_centavos(monto["value"]) if tipo == COMPLETADO and monto.get("value") else None,
            moneda=monto.get("currency_code"), captura_id=recurso.get("id"),
        )
