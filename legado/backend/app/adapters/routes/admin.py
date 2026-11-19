"""Rutas de administración. Todas exigen rol admin leído de la base en cada petición."""
from __future__ import annotations

from datetime import date, datetime, time, timedelta
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.adapters.dependencias import contenedor, solo_admin, uow
from app.adapters.esquemas import (EnvioConfig, EstadoEntrada, PedidoAdminSalida, ProductoAdminSalida,
                                   ProductoCambios, ProductoEntrada)
from app.application.use_cases.catalogo import (ActualizarProducto, ArchivarProducto, AsignarImagen,
                                                CrearProducto, ListarProductos)
from app.application.use_cases.pedidos import CambiarEstadoPedido, GenerarReporte
from app.infrastructure import imagenes

router = APIRouter(prefix="/api/admin", tags=["Administración"], dependencies=[Depends(solo_admin)])


@router.get("/productos", response_model=list[ProductoAdminSalida])
def productos(u=Depends(uow)):
    return [ProductoAdminSalida.de(p) for p in ListarProductos(u).ejecutar(incluir_inactivos=True)]


@router.post("/productos", status_code=201, response_model=ProductoAdminSalida)
def crear(datos: ProductoEntrada, u=Depends(uow)):
    return ProductoAdminSalida.de(CrearProducto(u).ejecutar(datos.model_dump()))


@router.put("/productos/{id}", response_model=ProductoAdminSalida)
def actualizar(id: int, datos: ProductoCambios, u=Depends(uow)):
    return ProductoAdminSalida.de(ActualizarProducto(u).ejecutar(id, datos.model_dump(exclude_none=True)))


@router.delete("/productos/{id}", status_code=204)
def archivar(id: int, u=Depends(uow)):
    ArchivarProducto(u).ejecutar(id)


@router.post("/productos/{id}/imagen", response_model=ProductoAdminSalida)
async def subir_imagen(id: int, archivo: UploadFile = File(...), u=Depends(uow), c=Depends(contenedor)):
    p = u.productos.por_id(id)
    if p is None:
        raise HTTPException(404, "Producto no encontrado")
    datos = await archivo.read(imagenes.MAX_BYTES + 1)
    try:
        base = imagenes.procesar(datos, Path(c.config.carpeta_media) / "productos", p.slug)
    except imagenes.ImagenInvalida as e:
        raise HTTPException(400, str(e))
    return ProductoAdminSalida.de(AsignarImagen(u).ejecutar(id, f"{c.config.url_api}/media/productos/{base}"))


@router.get("/pedidos", response_model=list[PedidoAdminSalida])
def pedidos(estado: Optional[str] = None, u=Depends(uow)):
    return [PedidoAdminSalida.de_admin(o, u.pagos.de_orden(o.id)) for o in u.ordenes.listar(estado)]


@router.get("/pedidos/{id}", response_model=PedidoAdminSalida)
def pedido(id: int, u=Depends(uow)):
    o = u.ordenes.por_id(id)
    if o is None:
        raise HTTPException(404, "Pedido no encontrado")
    return PedidoAdminSalida.de_admin(o, u.pagos.de_orden(o.id))


@router.put("/pedidos/{id}/estado", response_model=PedidoAdminSalida)
def cambiar_estado(id: int, datos: EstadoEntrada, u=Depends(uow), c=Depends(contenedor)):
    o = CambiarEstadoPedido(u, c.notificador, c.reloj).ejecutar(id, datos.estado, datos.paqueteria, datos.guia)
    return PedidoAdminSalida.de_admin(o, u.pagos.de_orden(o.id))


@router.get("/envio", response_model=EnvioConfig)
def ver_envio(u=Depends(uow)):
    e = u.configuracion.envio()
    u.confirmar()
    return EnvioConfig(costo_centavos=e.costo_centavos, gratis_desde_centavos=e.gratis_desde_centavos, paqueteria=e.paqueteria)


@router.put("/envio", response_model=EnvioConfig)
def cambiar_envio(datos: EnvioConfig, u=Depends(uow)):
    e = u.configuracion.envio()
    e.costo_centavos, e.gratis_desde_centavos, e.paqueteria = datos.costo_centavos, datos.gratis_desde_centavos, datos.paqueteria
    u.confirmar()
    return datos


@router.get("/reporte")
def reporte(desde: Optional[date] = None, hasta: Optional[date] = None, u=Depends(uow)):
    hasta = hasta or date.today()
    desde = desde or (hasta - timedelta(days=30))
    r = GenerarReporte(u).ejecutar(datetime.combine(desde, time.min), datetime.combine(hasta, time.min) + timedelta(days=1))
    return {"desde": desde, "hasta": hasta, "pedidos": r.pedidos, "total_centavos": r.total_centavos,
            "envio_centavos": r.envio_centavos, "por_producto": r.por_producto, "por_dia": r.por_dia}
