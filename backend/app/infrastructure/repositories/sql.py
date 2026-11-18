"""Repositorios y unidad de trabajo con SQLAlchemy (PostgreSQL en producción, SQLite en pruebas)."""
from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.domain.entities.orden import ENTREGADA, ENVIADA, PAGADA, PENDIENTE, ItemOrden, Orden
from app.domain.entities.pago import ConfiguracionEnvio, EventoWebhook, Pago
from app.domain.entities.producto import Producto
from app.domain.entities.usuario import Usuario


class ProductosSQL:
    def __init__(self, s: Session):
        self.s = s

    def listar(self, solo_activos: bool = True) -> list[Producto]:
        q = select(Producto).order_by(Producto.posicion, Producto.id)
        if solo_activos:
            q = q.where(Producto.activo.is_(True))
        return list(self.s.scalars(q))

    def por_id(self, id: int) -> Optional[Producto]:
        return self.s.get(Producto, id)

    def por_ids(self, ids: list[int]) -> list[Producto]:
        if not ids:
            return []
        return list(self.s.scalars(select(Producto).where(Producto.id.in_(ids))))

    def por_slug(self, slug: str) -> Optional[Producto]:
        return self.s.scalars(select(Producto).where(Producto.slug == slug)).first()

    def agregar(self, producto: Producto) -> None:
        self.s.add(producto)
        self.s.flush()

    def eliminar(self, producto: Producto) -> None:
        self.s.delete(producto)

    def apartar(self, producto_id: int, cantidad: int) -> bool:
        r = self.s.execute(
            update(Producto)
            .where(Producto.id == producto_id, Producto.stock >= cantidad)
            .values(stock=Producto.stock - cantidad)
            .execution_options(synchronize_session="fetch")
        )
        return r.rowcount == 1

    def devolver(self, producto_id: int, cantidad: int) -> None:
        self.s.execute(
            update(Producto).where(Producto.id == producto_id)
            .values(stock=Producto.stock + cantidad)
            .execution_options(synchronize_session="fetch")
        )

    def mas_vendidos(self, limite: int) -> list[tuple[int, int]]:
        q = (select(ItemOrden.producto_id, func.sum(ItemOrden.cantidad).label("n"))
             .join(Orden, Orden.id == ItemOrden.orden_id)
             .where(Orden.estado.in_((PAGADA, ENVIADA, ENTREGADA)))
             .group_by(ItemOrden.producto_id)
             .order_by(func.sum(ItemOrden.cantidad).desc())
             .limit(limite))
        return [(pid, int(n)) for pid, n in self.s.execute(q)]


class UsuariosSQL:
    def __init__(self, s: Session):
        self.s = s

    def por_id(self, id: int) -> Optional[Usuario]:
        return self.s.get(Usuario, id)

    def por_email(self, email: str) -> Optional[Usuario]:
        return self.s.scalars(select(Usuario).where(Usuario.email == email)).first()

    def listar(self) -> list[Usuario]:
        return list(self.s.scalars(select(Usuario).order_by(Usuario.id)))

    def agregar(self, usuario: Usuario) -> None:
        self.s.add(usuario)
        self.s.flush()


class OrdenesSQL:
    def __init__(self, s: Session):
        self.s = s

    def _uno(self, cond, bloquear: bool) -> Optional[Orden]:
        q = select(Orden).where(cond)
        if bloquear:
            q = q.with_for_update()
        return self.s.scalars(q).first()

    def por_id(self, id: int, bloquear: bool = False) -> Optional[Orden]:
        return self._uno(Orden.id == id, bloquear)

    def por_folio(self, folio: str, bloquear: bool = False) -> Optional[Orden]:
        return self._uno(Orden.folio == folio, bloquear)

    def de_usuario(self, usuario_id: int) -> list[Orden]:
        return list(self.s.scalars(select(Orden).where(Orden.usuario_id == usuario_id).order_by(Orden.id.desc())))

    def listar(self, estado: Optional[str] = None) -> list[Orden]:
        q = select(Orden).order_by(Orden.id.desc())
        if estado:
            q = q.where(Orden.estado == estado)
        return list(self.s.scalars(q))

    def pendientes_vencidas(self, ahora: datetime) -> list[Orden]:
        q = (select(Orden).where(Orden.estado == PENDIENTE, Orden.apartado_hasta < ahora)
             .with_for_update(skip_locked=True))
        return list(self.s.scalars(q))

    def pagadas_entre(self, desde: datetime, hasta: datetime) -> list[Orden]:
        q = select(Orden).where(Orden.pagado_en >= desde, Orden.pagado_en < hasta)
        return list(self.s.scalars(q))

    def agregar(self, orden: Orden) -> None:
        self.s.add(orden)
        self.s.flush()


class PagosSQL:
    def __init__(self, s: Session):
        self.s = s

    def por_referencia(self, proveedor: str, referencia: str) -> Optional[Pago]:
        q = select(Pago).where(Pago.proveedor == proveedor, Pago.referencia == referencia)
        return self.s.scalars(q).first()

    def de_orden(self, orden_id: int) -> list[Pago]:
        return list(self.s.scalars(select(Pago).where(Pago.orden_id == orden_id).order_by(Pago.id)))

    def agregar(self, pago: Pago) -> None:
        self.s.add(pago)
        self.s.flush()


class ConfiguracionSQL:
    def __init__(self, s: Session):
        self.s = s

    def envio(self) -> ConfiguracionEnvio:
        c = self.s.get(ConfiguracionEnvio, 1)
        if c is None:
            c = ConfiguracionEnvio()
            self.s.add(c)
            self.s.flush()
        return c


class EventosSQL:
    def __init__(self, s: Session):
        self.s = s

    def existe(self, proveedor: str, evento_id: str) -> bool:
        q = select(EventoWebhook.id).where(EventoWebhook.proveedor == proveedor, EventoWebhook.evento_id == evento_id)
        return self.s.scalars(q).first() is not None

    def agregar(self, evento: EventoWebhook) -> None:
        self.s.add(evento)
        self.s.flush()


class UnidadTrabajoSQL:
    def __init__(self, sesion: Session):
        self.sesion = sesion
        self.productos = ProductosSQL(sesion)
        self.usuarios = UsuariosSQL(sesion)
        self.ordenes = OrdenesSQL(sesion)
        self.pagos = PagosSQL(sesion)
        self.configuracion = ConfiguracionSQL(sesion)
        self.eventos = EventosSQL(sesion)

    def confirmar(self) -> None:
        self.sesion.commit()

    def revertir(self) -> None:
        self.sesion.rollback()

    def refrescar(self, entidad: object) -> None:
        self.sesion.refresh(entidad)
