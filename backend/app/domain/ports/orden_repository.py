from abc import ABC, abstractmethod
from typing import List, Optional
from app.domain.entities.orden import Orden, EstadoOrden

class OrdenRepository(ABC):

    @abstractmethod
    def guardar(self, orden: Orden) -> Orden:
        pass

    @abstractmethod
    def obtener_por_id(self, id: int) -> Optional[Orden]:
        pass

    @abstractmethod
    def obtener_por_usuario(self, usuario_id: int) -> List[Orden]:
        pass

    @abstractmethod
    def obtener_todas(self) -> List[Orden]:
        pass

    @abstractmethod
    def actualizar_estado(self, id: int, estado: EstadoOrden) -> Orden:
        pass

    @abstractmethod
    def eliminar(self, id: int) -> bool:
        pass