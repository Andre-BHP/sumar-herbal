from dataclasses import dataclass, field
from typing import Optional
from datetime import datetime
from enum import Enum

class RemitenteType(str, Enum):
    CLIENTE = "cliente"
    ASISTENTE = "asistente"
    ADMIN = "admin"

@dataclass
class Mensaje:
    conversacion_id: str
    contenido: str
    remitente: RemitenteType
    timestamp: datetime = field(default_factory=datetime.now)
    id: Optional[int] = None

@dataclass
class Conversacion:
    cliente_id: str
    id: Optional[str] = None
    activa: bool = True
    fecha_inicio: datetime = field(default_factory=datetime.now)
    mensajes: list = field(default_factory=list)

    def agregar_mensaje(self, mensaje: Mensaje):
        self.mensajes.append(mensaje)

    def cerrar(self):
        self.activa = False