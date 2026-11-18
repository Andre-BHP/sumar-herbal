from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from app.domain.tiempo import ahora_utc
from typing import Optional

from app.domain.errores import DatosInvalidos

LINEAS = ("Microdosis", "Tinturas", "CBD", "Aromaterapia", "Cuidado personal")


@dataclass(eq=False)
class Producto:
    slug: str
    nombre: str
    linea: str
    precio_centavos: int
    stock: int = 0
    descripcion: str = ""
    presentacion: str = ""
    ingredientes: str = ""
    modo_uso: str = ""
    objetivo: str = ""
    imagen: Optional[str] = None
    venta_en_linea: bool = True
    activo: bool = True
    destacado: bool = False
    posicion: int = 0
    id: Optional[int] = None
    creado_en: datetime = field(default_factory=ahora_utc)
    actualizado_en: datetime = field(default_factory=ahora_utc)

    def validar(self) -> None:
        if not self.nombre.strip():
            raise DatosInvalidos("El nombre es obligatorio")
        if self.linea not in LINEAS:
            raise DatosInvalidos(f"Línea no válida: {self.linea}")
        if self.precio_centavos <= 0:
            raise DatosInvalidos("El precio debe ser mayor a 0")
        if self.stock < 0:
            raise DatosInvalidos("El stock no puede ser negativo")

    @property
    def se_puede_comprar(self) -> bool:
        return self.activo and self.venta_en_linea and self.stock > 0
