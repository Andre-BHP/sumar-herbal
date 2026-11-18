from abc import ABC, abstractmethod
from typing import Optional

class RespuestaAutomaticaPort(ABC):

    @abstractmethod
    def obtener_respuesta(self, mensaje: str) -> Optional[str]:
        pass

    @abstractmethod
    def es_pregunta_frecuente(self, mensaje: str) -> bool:
        pass