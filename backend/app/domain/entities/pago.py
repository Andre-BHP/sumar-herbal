from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from app.domain.tiempo import ahora_utc
from typing import Optional

PAYPAL = "paypal"
STRIPE = "stripe"

CREADO = "creado"
CAPTURADO = "capturado"
FALLIDO = "fallido"
REEMBOLSADO = "reembolsado"
MONTO_INCORRECTO = "monto_incorrecto"
SIN_STOCK = "capturado_sin_stock"


@dataclass(eq=False)
class Pago:
    orden_id: int
    proveedor: str
    referencia: str
    monto_centavos: int
    moneda: str = "MXN"
    estado: str = CREADO
    captura_id: Optional[str] = None
    detalle: Optional[str] = None
    id: Optional[int] = None
    creado_en: datetime = field(default_factory=ahora_utc)
    actualizado_en: datetime = field(default_factory=ahora_utc)


@dataclass(eq=False)
class ConfiguracionEnvio:
    costo_centavos: int = 12000
    gratis_desde_centavos: Optional[int] = None
    paqueteria: str = ""
    id: int = 1

    def calcular(self, subtotal_centavos: int) -> int:
        if self.gratis_desde_centavos is not None and subtotal_centavos >= self.gratis_desde_centavos:
            return 0
        return self.costo_centavos


@dataclass(eq=False)
class EventoWebhook:
    proveedor: str
    evento_id: str
    tipo: str
    id: Optional[int] = None
    recibido_en: datetime = field(default_factory=ahora_utc)
