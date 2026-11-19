from __future__ import annotations

import hmac
from collections import defaultdict
from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional

from app.application.use_cases.checkout import cancelar_y_devolver
from app.domain.entities.orden import CANCELADA, ENTREGADA, ENVIADA, PAGADA, Orden
from app.domain.errores import DatosInvalidos, NoEncontrado
from app.domain.ports.repositorios import UnidadTrabajo
from app.domain.ports.servicios import Notificador, Reloj


class RastrearPedido:
    """Pedido de invitado: se consulta con folio y correo."""

    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, folio: str, email: str) -> Orden:
        o = self.uow.ordenes.por_folio(folio.strip().upper())
        if o is None or not hmac.compare_digest(o.cliente_email, email.strip().lower()):
            raise NoEncontrado("No encontramos un pedido con ese folio y correo")
        return o


class MisPedidos:
    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, usuario_id: int) -> list[Orden]:
        return self.uow.ordenes.de_usuario(usuario_id)


class CambiarEstadoPedido:
    def __init__(self, uow: UnidadTrabajo, notificador: Notificador, reloj: Reloj):
        self.uow, self.notificador, self.reloj = uow, notificador, reloj

    def ejecutar(self, id: int, estado: str, paqueteria: str = "", guia: str = "") -> Orden:
        o = self.uow.ordenes.por_id(id, bloquear=True)
        if o is None:
            raise NoEncontrado("Pedido no encontrado")
        if estado == ENVIADA:
            o.marcar_enviada(paqueteria, guia, self.reloj.ahora())
        elif estado == ENTREGADA:
            o.marcar_entregada()
        elif estado == CANCELADA:
            cancelar_y_devolver(self.uow, o)
        else:
            raise DatosInvalidos("Desde la administración solo se marca enviada, entregada o cancelada; "
                                 "el pago lo confirma la pasarela")
        self.uow.confirmar()
        if estado == ENVIADA:
            self.notificador.pedido_enviado(o)
        return o


@dataclass
class ReporteVentas:
    desde: datetime
    hasta: datetime
    pedidos: int = 0
    total_centavos: int = 0
    envio_centavos: int = 0
    por_producto: list[dict] = field(default_factory=list)
    por_dia: list[dict] = field(default_factory=list)


class GenerarReporte:
    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, desde: datetime, hasta: datetime) -> ReporteVentas:
        if hasta <= desde:
            raise DatosInvalidos("El rango de fechas no es válido")
        ordenes = [o for o in self.uow.ordenes.pagadas_entre(desde, hasta)
                   if o.estado in (PAGADA, ENVIADA, ENTREGADA)]
        r = ReporteVentas(desde, hasta, pedidos=len(ordenes))
        prods: dict[int, dict] = {}
        dias: dict[str, int] = defaultdict(int)
        for o in ordenes:
            r.total_centavos += o.total_centavos
            r.envio_centavos += o.envio_centavos
            dias[(o.pagado_en or o.creado_en).date().isoformat()] += o.total_centavos
            for i in o.items:
                d = prods.setdefault(i.producto_id, {"producto_id": i.producto_id, "nombre": i.nombre_producto,
                                                     "piezas": 0, "total_centavos": 0})
                d["piezas"] += i.cantidad
                d["total_centavos"] += i.subtotal_centavos
        r.por_producto = sorted(prods.values(), key=lambda d: -d["total_centavos"])
        r.por_dia = [{"dia": k, "total_centavos": v} for k, v in sorted(dias.items())]
        return r


def obtener_pedido(uow: UnidadTrabajo, id: int) -> Optional[Orden]:
    return uow.ordenes.por_id(id)
