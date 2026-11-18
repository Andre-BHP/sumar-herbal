"""Rutas públicas: catálogo, envío, cotización, pedido y rastreo."""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends

from app.adapters.dependencias import contenedor, uow, usuario_opcional
from app.adapters.esquemas import (CotizarEntrada, PedidoEntrada, PedidoSalida, ProductoSalida,
                                   RastrearEntrada)
from app.application.use_cases.catalogo import ListarProductos, MasVendidos, ObtenerProducto
from app.application.use_cases.checkout import (Cotizar, CrearPedido, DatosCliente, DatosEnvio,
                                                LineaSolicitada)
from app.application.use_cases.pedidos import RastrearPedido
from app.domain.entities.usuario import Usuario

router = APIRouter(prefix="/api", tags=["Tienda"])


def _lineas(datos: CotizarEntrada) -> list[LineaSolicitada]:
    return [LineaSolicitada(l.producto_id, l.cantidad) for l in datos.lineas]


@router.get("/productos", response_model=list[ProductoSalida])
def productos(u=Depends(uow)):
    return [ProductoSalida.de(p) for p in ListarProductos(u).ejecutar()]


@router.get("/productos/mas-vendidos", response_model=list[ProductoSalida])
def mas_vendidos(limite: int = 4, u=Depends(uow)):
    return [ProductoSalida.de(p) for p in MasVendidos(u).ejecutar(max(1, min(limite, 12)))]


@router.get("/productos/{slug}", response_model=ProductoSalida)
def producto(slug: str, u=Depends(uow)):
    return ProductoSalida.de(ObtenerProducto(u).ejecutar(slug))


@router.get("/envio")
def envio(u=Depends(uow)):
    c = u.configuracion.envio()
    u.confirmar()
    return {"costo_centavos": c.costo_centavos, "gratis_desde_centavos": c.gratis_desde_centavos}


@router.post("/checkout/cotizar")
def cotizar(datos: CotizarEntrada, u=Depends(uow)):
    cot = Cotizar(u).ejecutar(_lineas(datos))
    return {
        "lineas": [{"producto_id": l.producto_id, "nombre": l.nombre, "cantidad": l.cantidad,
                    "precio_unitario_centavos": l.precio_unitario_centavos,
                    "subtotal_centavos": l.subtotal_centavos} for l in cot.lineas],
        "subtotal_centavos": cot.subtotal_centavos,
        "envio_centavos": cot.envio_centavos,
        "total_centavos": cot.total_centavos,
    }


@router.post("/checkout/pedido", status_code=201, response_model=PedidoSalida)
def crear_pedido(datos: PedidoEntrada, u=Depends(uow), c=Depends(contenedor),
                 usuario: Optional[Usuario] = Depends(usuario_opcional)):
    orden = CrearPedido(u, c.reloj, c.config.minutos_apartado).ejecutar(
        _lineas(datos),
        DatosCliente(datos.cliente.nombre, str(datos.cliente.email), datos.cliente.telefono),
        DatosEnvio(**datos.envio.model_dump()),
        usuario_id=usuario.id if usuario else None,
        notas=datos.notas,
    )
    return PedidoSalida.de(orden)


@router.post("/pedidos/rastrear", response_model=PedidoSalida)
def rastrear(datos: RastrearEntrada, u=Depends(uow)):
    return PedidoSalida.de(RastrearPedido(u).ejecutar(datos.folio, str(datos.email)))
