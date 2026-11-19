from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from app.domain.tiempo import ahora_utc
from typing import Optional

ROL_ADMIN = "admin"
ROL_CLIENTE = "cliente"


@dataclass(eq=False)
class Usuario:
    nombre: str
    email: str
    password_hash: str
    rol: str = ROL_CLIENTE
    telefono: Optional[str] = None
    activo: bool = True
    id: Optional[int] = None
    creado_en: datetime = field(default_factory=ahora_utc)

    @property
    def es_admin(self) -> bool:
        return self.rol == ROL_ADMIN
