"""Tablas y mapeo imperativo: las entidades del dominio no importan SQLAlchemy."""
from __future__ import annotations

from sqlalchemy import (Boolean, Column, DateTime, ForeignKey, Index, Integer,
                        MetaData, String, Table, Text, UniqueConstraint)
from sqlalchemy.orm import registry, relationship

from app.domain.entities.orden import ItemOrden, Orden
from app.domain.entities.pago import ConfiguracionEnvio, EventoWebhook, Pago
from app.domain.entities.producto import Producto
from app.domain.entities.usuario import Usuario

metadata = MetaData(naming_convention={
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
})
mapeo = registry(metadata=metadata)

productos = Table(
    "productos", metadata,
    Column("id", Integer, primary_key=True),
    Column("slug", String(120), nullable=False, unique=True),
    Column("nombre", String(160), nullable=False),
    Column("linea", String(40), nullable=False, index=True),
    Column("precio_centavos", Integer, nullable=False),
    Column("stock", Integer, nullable=False, default=0),
    Column("descripcion", Text, nullable=False, default=""),
    Column("presentacion", String(120), nullable=False, default=""),
    Column("ingredientes", Text, nullable=False, default=""),
    Column("modo_uso", Text, nullable=False, default=""),
    Column("objetivo", String(80), nullable=False, default=""),
    Column("imagen", String(200)),
    Column("venta_en_linea", Boolean, nullable=False, default=True),
    Column("activo", Boolean, nullable=False, default=True),
    Column("destacado", Boolean, nullable=False, default=False),
    Column("posicion", Integer, nullable=False, default=0),
    Column("creado_en", DateTime, nullable=False),
    Column("actualizado_en", DateTime, nullable=False),
)

usuarios = Table(
    "usuarios", metadata,
    Column("id", Integer, primary_key=True),
    Column("nombre", String(120), nullable=False),
    Column("email", String(200), nullable=False, unique=True),
    Column("password_hash", String(200), nullable=False),
    Column("rol", String(20), nullable=False, default="cliente"),
    Column("telefono", String(30)),
    Column("activo", Boolean, nullable=False, default=True),
    Column("creado_en", DateTime, nullable=False),
)

ordenes = Table(
    "ordenes", metadata,
    Column("id", Integer, primary_key=True),
    Column("folio", String(20), nullable=False, unique=True),
    Column("usuario_id", Integer, ForeignKey("usuarios.id"), index=True),
    Column("cliente_nombre", String(120), nullable=False),
    Column("cliente_email", String(200), nullable=False, index=True),
    Column("cliente_telefono", String(30), nullable=False),
    Column("envio_calle", String(200), nullable=False),
    Column("envio_colonia", String(120), nullable=False),
    Column("envio_ciudad", String(120), nullable=False),
    Column("envio_estado", String(80), nullable=False),
    Column("envio_cp", String(5), nullable=False),
    Column("envio_referencias", String(300), nullable=False, default=""),
    Column("subtotal_centavos", Integer, nullable=False),
    Column("envio_centavos", Integer, nullable=False),
    Column("total_centavos", Integer, nullable=False),
    Column("estado", String(20), nullable=False, index=True),
    Column("paqueteria", String(60)),
    Column("guia", String(80)),
    Column("notas", String(500)),
    Column("apartado_hasta", DateTime),
    Column("stock_liberado", Boolean, nullable=False, default=False),
    Column("creado_en", DateTime, nullable=False),
    Column("pagado_en", DateTime),
    Column("enviado_en", DateTime),
)

items_orden = Table(
    "items_orden", metadata,
    Column("id", Integer, primary_key=True),
    Column("orden_id", Integer, ForeignKey("ordenes.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("producto_id", Integer, ForeignKey("productos.id"), nullable=False, index=True),
    Column("nombre_producto", String(160), nullable=False),
    Column("precio_unitario_centavos", Integer, nullable=False),
    Column("cantidad", Integer, nullable=False),
)

pagos = Table(
    "pagos", metadata,
    Column("id", Integer, primary_key=True),
    Column("orden_id", Integer, ForeignKey("ordenes.id"), nullable=False, index=True),
    Column("proveedor", String(20), nullable=False),
    Column("referencia", String(120), nullable=False),
    Column("monto_centavos", Integer, nullable=False),
    Column("moneda", String(3), nullable=False),
    Column("estado", String(30), nullable=False),
    Column("captura_id", String(120)),
    Column("detalle", String(300)),
    Column("creado_en", DateTime, nullable=False),
    Column("actualizado_en", DateTime, nullable=False),
    UniqueConstraint("proveedor", "referencia", name="uq_pagos_proveedor_referencia"),
)

configuracion_envio = Table(
    "configuracion_envio", metadata,
    Column("id", Integer, primary_key=True),
    Column("costo_centavos", Integer, nullable=False),
    Column("gratis_desde_centavos", Integer),
    Column("paqueteria", String(60), nullable=False, default=""),
)

eventos_webhook = Table(
    "eventos_webhook", metadata,
    Column("id", Integer, primary_key=True),
    Column("proveedor", String(20), nullable=False),
    Column("evento_id", String(120), nullable=False),
    Column("tipo", String(60), nullable=False),
    Column("recibido_en", DateTime, nullable=False),
    UniqueConstraint("proveedor", "evento_id", name="uq_eventos_webhook_proveedor_evento"),
)

Index("ix_ordenes_estado_apartado", ordenes.c.estado, ordenes.c.apartado_hasta)

_mapeado = False


def mapear() -> None:
    global _mapeado
    if _mapeado:
        return
    mapeo.map_imperatively(Producto, productos)
    mapeo.map_imperatively(Usuario, usuarios)
    mapeo.map_imperatively(ItemOrden, items_orden)
    mapeo.map_imperatively(Orden, ordenes, properties={
        "items": relationship(ItemOrden, cascade="all, delete-orphan", lazy="selectin", order_by=items_orden.c.id),
    })
    mapeo.map_imperatively(Pago, pagos)
    mapeo.map_imperatively(ConfiguracionEnvio, configuracion_envio)
    mapeo.map_imperatively(EventoWebhook, eventos_webhook)
    _mapeado = True
