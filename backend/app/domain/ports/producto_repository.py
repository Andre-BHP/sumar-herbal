from abc import ABC, abstractmethod
from typing import List, Optional
from app.domain.entities.producto import Producto

class ProductoRepository(ABC):

    @abstractmethod
    def guardar(self, producto: Producto) -> Producto:
        pass

    @abstractmethod
    def obtener_por_id(self, id: int) -> Optional[Producto]:
        pass

    @abstractmethod
    def obtener_todos(self) -> List[Producto]:
        pass

    @abstractmethod
    def obtener_por_categoria(self, categoria: str) -> List[Producto]:
        pass

    @abstractmethod
    def actualizar(self, producto: Producto) -> Producto:
        pass

    @abstractmethod
    def eliminar(self, id: int) -> bool:
        pass