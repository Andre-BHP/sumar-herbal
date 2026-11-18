from typing import List, Optional
from sqlalchemy.orm import Session
from app.domain.entities.orden import Orden, ItemOrden, EstadoOrden
from app.domain.ports.orden_repository import OrdenRepository
from app.infrastructure.database.models import OrdenModel, ItemOrdenModel

class OrdenRepositoryImpl(OrdenRepository):

    def __init__(self, db: Session):
        self.db = db

    def _model_a_entidad(self, model: OrdenModel) -> Orden:
        items = [
            ItemOrden(
                id=item.id,
                producto_id=item.producto_id,
                nombre_producto=item.nombre_producto,
                precio_unitario=item.precio_unitario,
                cantidad=item.cantidad
            )
            for item in model.items
        ]
        return Orden(
            id=model.id,
            usuario_id=model.usuario_id,
            items=items,
            estado=EstadoOrden(model.estado.value),
            fecha_creacion=model.fecha_creacion,
            direccion_envio=model.direccion_envio,
            notas=model.notas
        )

    def guardar(self, orden: Orden) -> Orden:
        model = OrdenModel(
            usuario_id=orden.usuario_id,
            estado=orden.estado.value,
            direccion_envio=orden.direccion_envio,
            notas=orden.notas
        )
        self.db.add(model)
        self.db.flush()

        for item in orden.items:
            item_model = ItemOrdenModel(
                orden_id=model.id,
                producto_id=item.producto_id,
                nombre_producto=item.nombre_producto,
                precio_unitario=item.precio_unitario,
                cantidad=item.cantidad
            )
            self.db.add(item_model)

        self.db.commit()
        self.db.refresh(model)
        return self._model_a_entidad(model)

    def obtener_por_id(self, id: int) -> Optional[Orden]:
        model = self.db.query(OrdenModel).filter(OrdenModel.id == id).first()
        return self._model_a_entidad(model) if model else None

    def obtener_por_usuario(self, usuario_id: int) -> List[Orden]:
        models = self.db.query(OrdenModel).filter(
            OrdenModel.usuario_id == usuario_id
        ).all()
        return [self._model_a_entidad(m) for m in models]

    def obtener_todas(self) -> List[Orden]:
        models = self.db.query(OrdenModel).all()
        return [self._model_a_entidad(m) for m in models]

    def actualizar_estado(self, id: int, estado: EstadoOrden) -> Orden:
        model = self.db.query(OrdenModel).filter(OrdenModel.id == id).first()
        if not model:
            raise ValueError(f"Orden con id {id} no encontrada")
        model.estado = estado.value
        self.db.commit()
        self.db.refresh(model)
        return self._model_a_entidad(model)

    def eliminar(self, id: int) -> bool:
        model = self.db.query(OrdenModel).filter(OrdenModel.id == id).first()
        if not model:
            return False
        self.db.delete(model)
        self.db.commit()
        return True