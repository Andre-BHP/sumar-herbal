from abc import ABC, abstractmethod
from typing import List, Optional
from app.domain.entities.mensaje import Mensaje, Conversacion

class ChatRepository(ABC):

    @abstractmethod
    def guardar_mensaje(self, mensaje: Mensaje) -> Mensaje:
        pass

    @abstractmethod
    def obtener_mensajes_por_conversacion(self, conversacion_id: str) -> List[Mensaje]:
        pass

    @abstractmethod
    def guardar_conversacion(self, conversacion: Conversacion) -> Conversacion:
        pass

    @abstractmethod
    def obtener_conversacion(self, id: str) -> Optional[Conversacion]:
        pass

    @abstractmethod
    def obtener_todas_conversaciones(self) -> List[Conversacion]:
        pass

    @abstractmethod
    def cerrar_conversacion(self, id: str) -> bool:
        pass