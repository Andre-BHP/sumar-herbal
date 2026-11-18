from typing import List, Optional
from app.domain.entities.producto import Producto
from app.domain.ports.producto_repository import ProductoRepository

class CrearProducto:
    def __init__(self, repo: ProductoRepository):
        self.repo = repo

    def ejecutar(self, datos: dict) -> Producto:
        if datos["precio"] <= 0:
            raise ValueError("El precio debe ser mayor a 0")
        if datos["stock"] < 0:
            raise ValueError("El stock no puede ser negativo")
        producto = Producto(
            nombre=datos["nombre"],
            descripcion=datos["descripcion"],
            precio=datos["precio"],
            stock=datos["stock"],
            categoria=datos["categoria"],
            imagen=datos.get("imagen"),
            disponible=datos.get("disponible", True)
        )
        return self.repo.guardar(producto)

class ObtenerProductos:
    def __init__(self, repo: ProductoRepository):
        self.repo = repo

    def ejecutar(self, categoria: Optional[str] = None) -> List[Producto]:
        if categoria:
            return self.repo.obtener_por_categoria(categoria)
        return self.repo.obtener_todos()

class ObtenerProductoPorId:
    def __init__(self, repo: ProductoRepository):
        self.repo = repo

    def ejecutar(self, id: int) -> Producto:
        producto = self.repo.obtener_por_id(id)
        if not producto:
            raise ValueError(f"Producto con id {id} no encontrado")
        return producto

class ActualizarProducto:
    def __init__(self, repo: ProductoRepository):
        self.repo = repo

    def ejecutar(self, id: int, datos: dict) -> Producto:
        producto = self.repo.obtener_por_id(id)
        if not producto:
            raise ValueError(f"Producto con id {id} no encontrado")
        if "nombre" in datos:
            producto.nombre = datos["nombre"]
        if "descripcion" in datos:
            producto.descripcion = datos["descripcion"]
        if "precio" in datos:
            if datos["precio"] <= 0:
                raise ValueError("El precio debe ser mayor a 0")
            producto.precio = datos["precio"]
        if "stock" in datos:
            if datos["stock"] < 0:
                raise ValueError("El stock no puede ser negativo")
            producto.stock = datos["stock"]
            producto.actualizar_disponibilidad()
        if "categoria" in datos:
            producto.categoria = datos["categoria"]
        if "imagen" in datos:
            producto.imagen = datos["imagen"]
        return self.repo.actualizar(producto)

class EliminarProducto:
    def __init__(self, repo: ProductoRepository):
        self.repo = repo

    def ejecutar(self, id: int) -> bool:
        producto = self.repo.obtener_por_id(id)
        if not producto:
            raise ValueError(f"Producto con id {id} no encontrado")
        return self.repo.eliminar(id)