from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from app.domain.tiempo import ahora_utc
from typing import Optional

from app.domain.errores import TransicionInvalida

PENDIENTE = "pendiente"
PAGADA = "pagada"
ENVIADA = "enviada"
ENTREGADA = "entregada"
CANCELADA = "cancelada"
ESTADOS = (PENDIENTE, PAGADA, ENVIADA, ENTREGADA, CANCELADA)

_TRANSICIONES = {
    PENDIENTE: {PAGADA, CANCELADA},
    PAGADA: {ENVIADA, CANCELADA},
    ENVIADA: {ENTREGADA},
    ENTREGADA: set(),
    CANCELADA: set(),
}


@dataclass(eq=False)
class ItemOrden:
    producto_id: int
    nombre_producto: str
    precio_unitario_centavos: int
    cantidad: int
    id: Optional[int] = None
    orden_id: Optional[int] = None

    @property
    def subtotal_centavos(self) -> int:
        return self.precio_unitario_centavos * self.cantidad


@dataclass(eq=False)
class Orden:
    folio: str
    cliente_nombre: str
    cliente_email: str
    cliente_telefono: str
    envio_calle: str
    envio_colonia: str
    envio_ciudad: str
    envio_estado: str
    envio_cp: str
    subtotal_centavos: int
    envio_centavos: int
    total_centavos: int
    items: list[ItemOrden] = field(default_factory=list)
    envio_referencias: str = ""
    usuario_id: Optional[int] = None
    estado: str = PENDIENTE
    paqueteria: Optional[str] = None
    guia: Optional[str] = None
    notas: Optional[str] = None
    apartado_hasta: Optional[datetime] = None
    stock_liberado: bool = False
    id: Optional[int] = None
    creado_en: datetime = field(default_factory=ahora_utc)
    pagado_en: Optional[datetime] = None
    enviado_en: Optional[datetime] = None

    def _pasar_a(self, nuevo: str) -> None:
        if nuevo not in _TRANSICIONES[self.estado]:
            raise TransicionInvalida(f"No se puede pasar de {self.estado} a {nuevo}")
        self.estado = nuevo

    def marcar_pagada(self, ahora: datetime) -> None:
        self._pasar_a(PAGADA)
        self.pagado_en = ahora
        self.apartado_hasta = None

    def marcar_enviada(self, paqueteria: str, guia: str, ahora: datetime) -> None:
        if not paqueteria.strip() or not guia.strip():
            raise TransicionInvalida("Para marcar como enviada hacen falta la paquetería y el número de guía")
        self._pasar_a(ENVIADA)
        self.paqueteria = paqueteria.strip()
        self.guia = guia.strip()
        self.enviado_en = ahora

    def marcar_entregada(self) -> None:
        self._pasar_a(ENTREGADA)

    def cancelar(self) -> None:
        self._pasar_a(CANCELADA)

    def reactivar_por_pago(self, ahora: datetime) -> None:
        """Un pago llegó después de que venció el apartado y el stock se volvió a apartar."""
        if self.estado != CANCELADA or not self.stock_liberado:
            raise TransicionInvalida("Solo se reactiva un pedido cancelado por apartado vencido")
        self.estado = PAGADA
        self.stock_liberado = False
        self.pagado_en = ahora
        self.apartado_hasta = None

    def apartado_vencido(self, ahora: datetime) -> bool:
        return self.estado == PENDIENTE and self.apartado_hasta is not None and self.apartado_hasta < ahora
