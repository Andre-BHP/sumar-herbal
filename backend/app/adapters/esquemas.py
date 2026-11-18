"""Esquemas de entrada y salida de la API. El dinero sale en centavos (enteros) para no perder precisión."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.domain.entities.orden import Orden
from app.domain.entities.producto import Producto


class ProductoSalida(BaseModel):
    id: int
    slug: str
    nombre: str
    linea: str
    precio_centavos: int
    stock: int
    disponible: bool
    descripcion: str
    presentacion: str
    ingredientes: str
    modo_uso: str
    objetivo: str
    imagen: Optional[str]
    venta_en_linea: bool
    destacado: bool

    @classmethod
    def de(cls, p: Producto) -> "ProductoSalida":
        return cls(id=p.id, slug=p.slug, nombre=p.nombre, linea=p.linea, precio_centavos=p.precio_centavos,
                   stock=p.stock, disponible=p.se_puede_comprar, descripcion=p.descripcion,
                   presentacion=p.presentacion, ingredientes=p.ingredientes, modo_uso=p.modo_uso,
                   objetivo=p.objetivo, imagen=p.imagen, venta_en_linea=p.venta_en_linea, destacado=p.destacado)


class ProductoAdminSalida(ProductoSalida):
    activo: bool
    posicion: int

    @classmethod
    def de(cls, p: Producto) -> "ProductoAdminSalida":
        return cls(**ProductoSalida.de(p).model_dump(), activo=p.activo, posicion=p.posicion)


class ProductoEntrada(BaseModel):
    model_config = ConfigDict(extra="forbid")
    nombre: str = Field(min_length=2, max_length=160)
    linea: str
    precio_centavos: int = Field(gt=0, le=10_000_000)
    stock: int = Field(ge=0, le=100_000)
    descripcion: str = Field("", max_length=2000)
    presentacion: str = Field("", max_length=120)
    ingredientes: str = Field("", max_length=2000)
    modo_uso: str = Field("", max_length=1000)
    objetivo: str = Field("", max_length=80)
    venta_en_linea: bool = True
    activo: bool = True
    destacado: bool = False
    posicion: int = 0


class ProductoCambios(BaseModel):
    model_config = ConfigDict(extra="forbid")
    nombre: Optional[str] = Field(None, min_length=2, max_length=160)
    linea: Optional[str] = None
    precio_centavos: Optional[int] = Field(None, gt=0, le=10_000_000)
    stock: Optional[int] = Field(None, ge=0, le=100_000)
    descripcion: Optional[str] = Field(None, max_length=2000)
    presentacion: Optional[str] = Field(None, max_length=120)
    ingredientes: Optional[str] = Field(None, max_length=2000)
    modo_uso: Optional[str] = Field(None, max_length=1000)
    objetivo: Optional[str] = Field(None, max_length=80)
    venta_en_linea: Optional[bool] = None
    activo: Optional[bool] = None
    destacado: Optional[bool] = None
    posicion: Optional[int] = None


class LineaEntrada(BaseModel):
    producto_id: int
    cantidad: int = Field(gt=0, le=20)


class CotizarEntrada(BaseModel):
    lineas: list[LineaEntrada] = Field(min_length=1, max_length=30)


class ClienteEntrada(BaseModel):
    nombre: str = Field(min_length=2, max_length=120)
    email: EmailStr
    telefono: str = Field(min_length=10, max_length=20)


class EnvioEntrada(BaseModel):
    calle: str = Field(min_length=3, max_length=200)
    colonia: str = Field(min_length=2, max_length=120)
    ciudad: str = Field(min_length=2, max_length=120)
    estado: str = Field(min_length=2, max_length=80)
    cp: str = Field(pattern=r"^\d{5}$")
    referencias: str = Field("", max_length=300)


class PedidoEntrada(CotizarEntrada):
    cliente: ClienteEntrada
    envio: EnvioEntrada
    notas: Optional[str] = Field(None, max_length=500)


class FolioEntrada(BaseModel):
    folio: str = Field(min_length=5, max_length=20)


class RastrearEntrada(FolioEntrada):
    email: EmailStr


class ItemSalida(BaseModel):
    producto_id: int
    nombre_producto: str
    precio_unitario_centavos: int
    cantidad: int
    subtotal_centavos: int


class PedidoSalida(BaseModel):
    folio: str
    estado: str
    cliente_nombre: str
    items: list[ItemSalida]
    subtotal_centavos: int
    envio_centavos: int
    total_centavos: int
    envio_ciudad: str
    envio_estado: str
    paqueteria: Optional[str]
    guia: Optional[str]
    apartado_hasta: Optional[datetime]
    creado_en: datetime
    pagado_en: Optional[datetime]
    enviado_en: Optional[datetime]

    @classmethod
    def de(cls, o: Orden) -> "PedidoSalida":
        return cls(
            folio=o.folio, estado=o.estado, cliente_nombre=o.cliente_nombre,
            items=[ItemSalida(producto_id=i.producto_id, nombre_producto=i.nombre_producto,
                              precio_unitario_centavos=i.precio_unitario_centavos, cantidad=i.cantidad,
                              subtotal_centavos=i.subtotal_centavos) for i in o.items],
            subtotal_centavos=o.subtotal_centavos, envio_centavos=o.envio_centavos, total_centavos=o.total_centavos,
            envio_ciudad=o.envio_ciudad, envio_estado=o.envio_estado, paqueteria=o.paqueteria, guia=o.guia,
            apartado_hasta=o.apartado_hasta, creado_en=o.creado_en, pagado_en=o.pagado_en, enviado_en=o.enviado_en)


class PagoSalida(BaseModel):
    proveedor: str
    referencia: str
    estado: str
    monto_centavos: int
    captura_id: Optional[str]
    creado_en: datetime


class PedidoAdminSalida(PedidoSalida):
    id: int
    cliente_email: str
    cliente_telefono: str
    envio_calle: str
    envio_colonia: str
    envio_cp: str
    envio_referencias: str
    notas: Optional[str]
    pagos: list[PagoSalida] = []

    @classmethod
    def de_admin(cls, o: Orden, pagos: list) -> "PedidoAdminSalida":
        return cls(**PedidoSalida.de(o).model_dump(), id=o.id, cliente_email=o.cliente_email,
                   cliente_telefono=o.cliente_telefono, envio_calle=o.envio_calle, envio_colonia=o.envio_colonia,
                   envio_cp=o.envio_cp, envio_referencias=o.envio_referencias, notas=o.notas,
                   pagos=[PagoSalida(proveedor=p.proveedor, referencia=p.referencia, estado=p.estado,
                                     monto_centavos=p.monto_centavos, captura_id=p.captura_id, creado_en=p.creado_en)
                          for p in pagos])


class EstadoEntrada(BaseModel):
    estado: str
    paqueteria: str = Field("", max_length=60)
    guia: str = Field("", max_length=80)


class EnvioConfig(BaseModel):
    costo_centavos: int = Field(ge=0, le=1_000_000)
    gratis_desde_centavos: Optional[int] = Field(None, ge=0, le=100_000_000)
    paqueteria: str = Field("", max_length=60)


class RegistroEntrada(BaseModel):
    nombre: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    telefono: Optional[str] = Field(None, max_length=20)


class LoginEntrada(BaseModel):
    email: EmailStr
    password: str = Field(max_length=128)


class RefrescoEntrada(BaseModel):
    refresh_token: str
