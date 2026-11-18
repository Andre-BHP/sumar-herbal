from typing import List, Optional
from sqlalchemy.orm import Session
from app.domain.entities.producto import Producto
from app.domain.ports.producto_repository import ProductoRepository
from app.infrastructure.database.models import ProductoModel

class ProductoRepositoryImpl(ProductoRepository):

    def __init__(self, db: Session):
        self.db = db

    def _model_a_entidad(self, model: ProductoModel) -> Producto:
        return Producto(
            id=model.id,
            nombre=model.nombre,
            descripcion=model.descripcion,
            precio=model.precio,
            stock=model.stock,
            categoria=model.categoria,
            imagen=model.imagen,
            disponible=model.disponible
        )

    def guardar(self, producto: Producto) -> Producto:
        model = ProductoModel(
            nombre=producto.nombre,
            descripcion=producto.descripcion,
            precio=producto.precio,
            stock=producto.stock,
            categoria=producto.categoria,
            imagen=producto.imagen,
            disponible=producto.disponible
        )
        self.db.add(model)
        self.db.commit()
        self.db.refresh(model)
        return self._model_a_entidad(model)

    def obtener_por_id(self, id: int) -> Optional[Producto]:
        model = self.db.query(ProductoModel).filter(ProductoModel.id == id).first()
        return self._model_a_entidad(model) if model else None

    def obtener_todos(self) -> List[Producto]:
        models = self.db.query(ProductoModel).all()
        return [self._model_a_entidad(m) for m in models]

    def obtener_por_categoria(self, categoria: str) -> List[Producto]:
        models = self.db.query(ProductoModel).filter(
            ProductoModel.categoria == categoria
        ).all()
        return [self._model_a_entidad(m) for m in models]

    def actualizar(self, producto: Producto) -> Producto:
        model = self.db.query(ProductoModel).filter(
            ProductoModel.id == producto.id
        ).first()
        if not model:
            raise ValueError(f"Producto con id {producto.id} no encontrado")
        model.nombre = producto.nombre
        model.descripcion = producto.descripcion
        model.precio = producto.precio
        model.stock = producto.stock
        model.categoria = producto.categoria
        model.imagen = producto.imagen
        model.disponible = producto.disponible
        self.db.commit()
        self.db.refresh(model)
        return self._model_a_entidad(model)

    def eliminar(self, id: int) -> bool:
        model = self.db.query(ProductoModel).filter(ProductoModel.id == id).first()
        if not model:
            return False
        self.db.delete(model)
        self.db.commit()
        return True