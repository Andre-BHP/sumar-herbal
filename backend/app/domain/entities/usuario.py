from dataclasses import dataclass, field
from typing import Optional
from enum import Enum

class RolUsuario(str, Enum):
    ADMIN = "admin"
    CLIENTE = "cliente"

@dataclass
class Usuario:
    nombre: str
    email: str
    password_hash: str
    rol: RolUsuario = RolUsuario.CLIENTE
    telefono: Optional[str] = None
    direccion: Optional[str] = None
    activo: bool = True
    id: Optional[int] = None

    def es_admin(self) -> bool:
        return self.rol == RolUsuario.ADMIN

    def desactivar(self):
        self.activo = False

    def activar(self):
        self.activo = True