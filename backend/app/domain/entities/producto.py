from dataclasses import dataclass
from typing import Optional

@dataclass
class Producto:
    nombre: str
    descripcion: str
    precio: float
    stock: int
    categoria: str
    imagen: Optional[str] = None
    disponible: bool = True
    id: Optional[int] = None

    def tiene_stock(self) -> bool:
        return self.stock > 0

    def reducir_stock(self, cantidad: int):
        if cantidad > self.stock:
            raise ValueError(f"Stock insuficiente. Disponible: {self.stock}")
        self.stock -= cantidad

    def actualizar_disponibilidad(self):
        self.disponible = self.stock > 0