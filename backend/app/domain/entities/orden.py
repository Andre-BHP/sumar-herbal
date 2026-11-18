from dataclasses import dataclass, field
from typing import List, Optional
from enum import Enum
from datetime import datetime

class EstadoOrden(str, Enum):
    PENDIENTE = "pendiente"
    PAGADA = "pagada"
    ENVIADA = "enviada"
    ENTREGADA = "entregada"
    CANCELADA = "cancelada"

@dataclass
class ItemOrden:
    producto_id: int
    nombre_producto: str
    precio_unitario: float
    cantidad: int
    id: Optional[int] = None

    def subtotal(self) -> float:
        return self.precio_unitario * self.cantidad

@dataclass
class Orden:
    usuario_id: int
    items: List[ItemOrden] = field(default_factory=list)
    estado: EstadoOrden = EstadoOrden.PENDIENTE
    fecha_creacion: datetime = field(default_factory=datetime.now)
    direccion_envio: Optional[str] = None
    notas: Optional[str] = None
    id: Optional[int] = None

    def calcular_total(self) -> float:
        return sum(item.subtotal() for item in self.items)

    def cancelar(self):
        if self.estado == EstadoOrden.ENTREGADA:
            raise ValueError("No se puede cancelar una orden ya entregada")
        self.estado = EstadoOrden.CANCELADA

    def avanzar_estado(self):
        flujo = [
            EstadoOrden.PENDIENTE,
            EstadoOrden.PAGADA,
            EstadoOrden.ENVIADA,
            EstadoOrden.ENTREGADA
        ]
        idx = flujo.index(self.estado)
        if idx < len(flujo) - 1:
            self.estado = flujo[idx + 1]
        else:
            raise ValueError("La orden ya está en el estado final")
        