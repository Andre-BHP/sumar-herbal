"""Puertos hacia servicios externos: pasarelas de pago, correo y reloj."""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Mapping, Optional, Protocol

from app.domain.entities.orden import Orden

COMPLETADO = "pago_completado"
FALLIDO = "pago_fallido"
REEMBOLSADO = "pago_reembolsado"


@dataclass
class ResultadoCaptura:
    completada: bool
    monto_centavos: int
    moneda: str
    captura_id: Optional[str]
    estado_proveedor: str


@dataclass
class EventoPago:
    evento_id: str
    tipo: str
    referencia: Optional[str]
    monto_centavos: Optional[int] = None
    moneda: Optional[str] = None
    captura_id: Optional[str] = None


class PasarelaPayPal(Protocol):
    def crear_orden(self, folio: str, monto_centavos: int, moneda: str) -> str: ...
    def capturar(self, paypal_orden_id: str) -> ResultadoCaptura: ...
    def leer_webhook(self, encabezados: Mapping[str, str], cuerpo: bytes) -> Optional[EventoPago]:
        """Verifica la firma con PayPal. Devuelve None si la firma no es válida."""
        ...


class PasarelaStripe(Protocol):
    def crear_intento(self, folio: str, monto_centavos: int, moneda: str, email: str) -> tuple[str, str]:
        """Devuelve (payment_intent_id, client_secret)."""
        ...
    def leer_webhook(self, cuerpo: bytes, firma: str) -> Optional[EventoPago]: ...


class Notificador(Protocol):
    def pago_confirmado(self, orden: Orden) -> None: ...
    def pedido_enviado(self, orden: Orden) -> None: ...
    def aviso_tienda(self, asunto: str, texto: str) -> None: ...


class Reloj(Protocol):
    def ahora(self) -> datetime: ...
