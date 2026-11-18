from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime, Enum as SAEnum
from sqlalchemy.orm import relationship, declarative_base
from datetime import datetime
import enum

Base = declarative_base()

class RolEnum(str, enum.Enum):
    ADMIN = "admin"
    CLIENTE = "cliente"

class EstadoOrdenEnum(str, enum.Enum):
    PENDIENTE = "pendiente"
    PAGADA = "pagada"
    ENVIADA = "enviada"
    ENTREGADA = "entregada"
    CANCELADA = "cancelada"

class ProductoModel(Base):
    __tablename__ = "productos"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)
    descripcion = Column(String, nullable=False)
    precio = Column(Float, nullable=False)
    stock = Column(Integer, nullable=False, default=0)
    categoria = Column(String, nullable=False)
    imagen = Column(String, nullable=True)
    disponible = Column(Boolean, default=True)

    items = relationship("ItemOrdenModel", back_populates="producto")

class UsuarioModel(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    rol = Column(SAEnum(RolEnum), default=RolEnum.CLIENTE)
    telefono = Column(String, nullable=True)
    direccion = Column(String, nullable=True)
    activo = Column(Boolean, default=True)

    ordenes = relationship("OrdenModel", back_populates="usuario")

class OrdenModel(Base):
    __tablename__ = "ordenes"

    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    estado = Column(SAEnum(EstadoOrdenEnum), default=EstadoOrdenEnum.PENDIENTE)
    fecha_creacion = Column(DateTime, default=datetime.now)
    direccion_envio = Column(String, nullable=True)
    notas = Column(String, nullable=True)

    usuario = relationship("UsuarioModel", back_populates="ordenes")
    items = relationship("ItemOrdenModel", back_populates="orden")

class ItemOrdenModel(Base):
    __tablename__ = "items_orden"

    id = Column(Integer, primary_key=True, index=True)
    orden_id = Column(Integer, ForeignKey("ordenes.id"), nullable=False)
    producto_id = Column(Integer, ForeignKey("productos.id"), nullable=False)
    nombre_producto = Column(String, nullable=False)
    precio_unitario = Column(Float, nullable=False)
    cantidad = Column(Integer, nullable=False)

    orden = relationship("OrdenModel", back_populates="items")
    producto = relationship("ProductoModel", back_populates="items")