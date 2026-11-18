"""Adaptador de Stripe para Google Pay y tarjeta (PaymentIntent + Express Checkout Element)."""
from __future__ import annotations

import logging
from typing import Optional

import stripe

from app.domain.errores import PagoRechazado
from app.domain.ports.servicios import COMPLETADO, FALLIDO, REEMBOLSADO, EventoPago

log = logging.getLogger("sumar.stripe")


class StripePasarela:
    def __init__(self, llave_secreta: str, webhook_secret: str):
        self.cliente = stripe.StripeClient(llave_secreta) if llave_secreta else None
        self.webhook_secret = webhook_secret

    def crear_intento(self, folio: str, monto_centavos: int, moneda: str, email: str) -> tuple[str, str]:
        if self.cliente is None:
            raise PagoRechazado("Google Pay no está configurado")
        try:
            pi = self.cliente.v1.payment_intents.create(
                params={
                    "amount": monto_centavos,
                    "currency": moneda.lower(),
                    "automatic_payment_methods": {"enabled": True},
                    "metadata": {"folio": folio},
                    "receipt_email": email,
                    "description": f"Pedido {folio} Sumar Herbal",
                },
                options={"idempotency_key": f"intento-{folio}-{monto_centavos}"},
            )
        except stripe.StripeError as e:
            log.error("[Stripe] Error al crear intento de %s: %s", folio, e.user_message or e)
            raise PagoRechazado("No se pudo iniciar el pago") from e
        log.info("[Stripe] Intento %s para %s por %s centavos", pi.id, folio, monto_centavos)
        return pi.id, pi.client_secret

    def leer_webhook(self, cuerpo: bytes, firma: str) -> Optional[EventoPago]:
        try:
            ev = stripe.Webhook.construct_event(cuerpo, firma, self.webhook_secret)
        except (ValueError, stripe.SignatureVerificationError):
            log.warning("[Stripe] Firma de webhook no válida")
            return None
        obj = ev["data"]["object"]
        tipo = ev["type"]
        if tipo == "payment_intent.succeeded":
            return EventoPago(ev["id"], COMPLETADO, obj["id"], obj.get("amount_received"), obj.get("currency"), obj.get("latest_charge"))
        if tipo == "payment_intent.payment_failed":
            return EventoPago(ev["id"], FALLIDO, obj["id"])
        if tipo == "charge.refunded" and obj.get("refunded"):
            return EventoPago(ev["id"], REEMBOLSADO, obj.get("payment_intent"))
        log.info("[Stripe] Webhook %s ignorado", tipo)
        return None
