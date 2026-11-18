from typing import List
from app.domain.entities.orden import Orden, ItemOrden, EstadoOrden
from app.domain.ports.orden_repository import OrdenRepository
from app.domain.ports.producto_repository import ProductoRepository

class CrearOrden:
    def __init__(self, orden_repo: OrdenRepository, producto_repo: ProductoRepository):
        self.orden_repo = orden_repo
        self.producto_repo = producto_repo

    def ejecutar(self, datos: dict) -> Orden:
        if not datos["items"]:
            raise ValueError("La orden debe tener al menos un producto")
        

        items = []
        for item_data in datos["items"]:
            if item_data["cantidad"] <= 0:
                raise ValueError("La cantidad debe ser mayor a 0")
            producto = self.producto_repo.obtener_por_id(item_data["producto_id"])
            if not producto:
                raise ValueError(f"Producto {item_data['producto_id']} no encontrado")
            if not producto.tiene_stock():
                raise ValueError(f"Producto '{producto.nombre}' sin stock")
            if item_data["cantidad"] > producto.stock:
                raise ValueError(f"Stock insuficiente para '{producto.nombre}'. Disponible: {producto.stock}")

            producto.reducir_stock(item_data["cantidad"])
            producto.actualizar_disponibilidad()
            self.producto_repo.actualizar(producto)

            items.append(ItemOrden(
                producto_id=producto.id,
                nombre_producto=producto.nombre,
                precio_unitario=producto.precio,
                cantidad=item_data["cantidad"]
            ))

        orden = Orden(
            usuario_id=datos["usuario_id"],
            items=items,
            direccion_envio=datos.get("direccion_envio"),
            notas=datos.get("notas")
        )
        return self.orden_repo.guardar(orden)

class ObtenerMisOrdenes:
    def __init__(self, repo: OrdenRepository):
        self.repo = repo

    def ejecutar(self, usuario_id: int) -> List[Orden]:
        return self.repo.obtener_por_usuario(usuario_id)

class ObtenerTodasLasOrdenes:
    def __init__(self, repo: OrdenRepository):
        self.repo = repo

    def ejecutar(self) -> List[Orden]:
        return self.repo.obtener_todas()

class ObtenerOrdenPorId:
    def __init__(self, repo: OrdenRepository):
        self.repo = repo

    def ejecutar(self, id: int) -> Orden:
        orden = self.repo.obtener_por_id(id)
        if not orden:
            raise ValueError(f"Orden con id {id} no encontrada")
        return orden

class ActualizarEstadoOrden:
    def __init__(self, repo: OrdenRepository):
        self.repo = repo

    def ejecutar(self, id: int, estado: str) -> Orden:
        orden = self.repo.obtener_por_id(id)
        if not orden:
            raise ValueError(f"Orden con id {id} no encontrada")
        try:
            nuevo_estado = EstadoOrden(estado)
        except ValueError:
            raise ValueError(f"Estado '{estado}' no válido")
        return self.orden_repo.actualizar_estado(id, nuevo_estado)

class CancelarOrden:
    def __init__(self, repo: OrdenRepository):
        self.repo = repo

    def ejecutar(self, id: int, usuario_id: int) -> Orden:
        orden = self.repo.obtener_por_id(id)
        if not orden:
            raise ValueError(f"Orden con id {id} no encontrada")
        if orden.usuario_id != usuario_id:
            raise ValueError("No tienes permiso para cancelar esta orden")
        orden.cancelar()
        return self.repo.actualizar_estado(id, EstadoOrden.CANCELADA)