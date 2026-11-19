from typing import List, Optional
from app.domain.entities.mensaje import Mensaje, Conversacion, RemitenteType
from app.domain.ports.chat_repository import ChatRepository
from datetime import datetime

class ChatRepositoryImpl(ChatRepository):
    def __init__(self):
        self._mensajes: List[Mensaje] = []
        self._conversaciones: List[Conversacion] = []
        self._id_counter = 1

    def guardar_mensaje(self, mensaje: Mensaje) -> Mensaje:
        mensaje.id = self._id_counter
        self._id_counter += 1
        self._mensajes.append(mensaje)
        return mensaje

    def obtener_mensajes_por_conversacion(self, conversacion_id: str) -> List[Mensaje]:
        return [m for m in self._mensajes if m.conversacion_id == conversacion_id]

    def guardar_conversacion(self, conversacion: Conversacion) -> Conversacion:
        self._conversaciones.append(conversacion)
        return conversacion

    def obtener_conversacion(self, id: str) -> Optional[Conversacion]:
        return next((c for c in self._conversaciones if c.id == id), None)

    def obtener_todas_conversaciones(self) -> List[Conversacion]:
        return self._conversaciones

    def cerrar_conversacion(self, id: str) -> bool:
        conversacion = self.obtener_conversacion(id)
        if not conversacion:
            return False
        conversacion.cerrar()
        return True