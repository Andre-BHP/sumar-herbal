from __future__ import annotations

import re
import unicodedata
from typing import Optional

from app.domain.entities.producto import Producto
from app.domain.errores import DatosInvalidos, NoEncontrado
from app.domain.ports.repositorios import UnidadTrabajo

CAMPOS_EDITABLES = ("nombre", "linea", "precio_centavos", "stock", "descripcion", "presentacion",
                    "ingredientes", "modo_uso", "objetivo", "venta_en_linea", "activo", "destacado", "posicion")


def slugificar(texto: str) -> str:
    t = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")


class ListarProductos:
    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, incluir_inactivos: bool = False) -> list[Producto]:
        return self.uow.productos.listar(solo_activos=not incluir_inactivos)


class ObtenerProducto:
    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, slug: str) -> Producto:
        p = self.uow.productos.por_slug(slug)
        if p is None or not p.activo:
            raise NoEncontrado("Producto no encontrado")
        return p


class MasVendidos:
    """Los más vendidos según órdenes pagadas; si aún no hay ventas, los destacados."""

    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, limite: int = 4) -> list[Producto]:
        ids = [pid for pid, _ in self.uow.productos.mas_vendidos(limite * 2)]
        por_id = {p.id: p for p in self.uow.productos.por_ids(ids)}
        lista = [por_id[i] for i in ids if i in por_id and por_id[i].activo][:limite]
        if len(lista) < limite:
            usados = {p.id for p in lista}
            extra = [p for p in self.uow.productos.listar() if p.destacado and p.id not in usados]
            extra += [p for p in self.uow.productos.listar() if p.id not in usados and p not in extra]
            lista += extra[: limite - len(lista)]
        return lista


class CrearProducto:
    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, datos: dict) -> Producto:
        slug = datos.get("slug") or slugificar(datos.get("nombre", ""))
        if not slug:
            raise DatosInvalidos("El nombre es obligatorio")
        if self.uow.productos.por_slug(slug):
            raise DatosInvalidos("Ya existe un producto con ese nombre")
        p = Producto(slug=slug, **{k: v for k, v in datos.items() if k in CAMPOS_EDITABLES})
        p.validar()
        self.uow.productos.agregar(p)
        self.uow.confirmar()
        return p


class ActualizarProducto:
    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, id: int, cambios: dict) -> Producto:
        p = self.uow.productos.por_id(id)
        if p is None:
            raise NoEncontrado("Producto no encontrado")
        for k, v in cambios.items():
            if k in CAMPOS_EDITABLES and v is not None:
                setattr(p, k, v)
        p.validar()
        self.uow.confirmar()
        return p


class ArchivarProducto:
    """No se borra para no romper pedidos anteriores; se oculta de la tienda."""

    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, id: int) -> None:
        p = self.uow.productos.por_id(id)
        if p is None:
            raise NoEncontrado("Producto no encontrado")
        p.activo = False
        self.uow.confirmar()


class AsignarImagen:
    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, id: int, nombre_imagen: str) -> Producto:
        p = self.uow.productos.por_id(id)
        if p is None:
            raise NoEncontrado("Producto no encontrado")
        p.imagen = nombre_imagen
        self.uow.confirmar()
        return p


def buscar_por_id(uow: UnidadTrabajo, id: int) -> Optional[Producto]:
    return uow.productos.por_id(id)
