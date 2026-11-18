"""Casos de uso del carrito: cotizar, crear el pedido con stock apartado y liberar apartados vencidos.

Los precios y el envío salen siempre de la base de datos. Lo que mande el navegador
solo se usa para saber qué productos y cuántos.
"""
from __future__ import annotations

import logging
import secrets
from dataclasses import dataclass
from datetime import timedelta
from typing import Optional

from app.domain.entities.orden import CANCELADA, ItemOrden, Orden
from app.domain.errores import DatosInvalidos, StockInsuficiente
from app.domain.ports.repositorios import UnidadTrabajo
from app.domain.ports.servicios import Reloj

log = logging.getLogger("sumar.checkout")

MAX_POR_PRODUCTO = 20
MAX_LINEAS = 30


@dataclass
class LineaSolicitada:
    producto_id: int
    cantidad: int


@dataclass
class LineaCotizada:
    producto_id: int
    nombre: str
    precio_unitario_centavos: int
    cantidad: int

    @property
    def subtotal_centavos(self) -> int:
        return self.precio_unitario_centavos * self.cantidad


@dataclass
class Cotizacion:
    lineas: list[LineaCotizada]
    subtotal_centavos: int
    envio_centavos: int

    @property
    def total_centavos(self) -> int:
        return self.subtotal_centavos + self.envio_centavos


@dataclass
class DatosCliente:
    nombre: str
    email: str
    telefono: str


@dataclass
class DatosEnvio:
    calle: str
    colonia: str
    ciudad: str
    estado: str
    cp: str
    referencias: str = ""


def _agrupar(lineas: list[LineaSolicitada]) -> dict[int, int]:
    if not lineas:
        raise DatosInvalidos("El carrito está vacío")
    agrupado: dict[int, int] = {}
    for l in lineas:
        if l.cantidad <= 0:
            raise DatosInvalidos("La cantidad debe ser mayor a 0")
        agrupado[l.producto_id] = agrupado.get(l.producto_id, 0) + l.cantidad
    if len(agrupado) > MAX_LINEAS:
        raise DatosInvalidos("Demasiados productos distintos en un solo pedido")
    for pid, cant in agrupado.items():
        if cant > MAX_POR_PRODUCTO:
            raise DatosInvalidos(f"Máximo {MAX_POR_PRODUCTO} piezas por producto")
    return agrupado


class Cotizar:
    def __init__(self, uow: UnidadTrabajo):
        self.uow = uow

    def ejecutar(self, lineas: list[LineaSolicitada]) -> Cotizacion:
        agrupado = _agrupar(lineas)
        productos = {p.id: p for p in self.uow.productos.por_ids(list(agrupado))}
        cotizadas: list[LineaCotizada] = []
        for pid, cant in agrupado.items():
            p = productos.get(pid)
            if p is None or not p.activo:
                raise DatosInvalidos(f"El producto {pid} no existe")
            if not p.venta_en_linea:
                raise DatosInvalidos(f"{p.nombre} se pide por WhatsApp")
            if p.stock < cant:
                raise StockInsuficiente(f"Solo quedan {p.stock} de {p.nombre}")
            cotizadas.append(LineaCotizada(p.id, p.nombre, p.precio_centavos, cant))
        subtotal = sum(l.subtotal_centavos for l in cotizadas)
        envio = self.uow.configuracion.envio().calcular(subtotal)
        return Cotizacion(cotizadas, subtotal, envio)


def _validar_cliente(c: DatosCliente, e: DatosEnvio) -> None:
    faltan = [n for n, v in (("nombre", c.nombre), ("correo", c.email), ("teléfono", c.telefono),
                             ("calle", e.calle), ("colonia", e.colonia), ("ciudad", e.ciudad),
                             ("estado", e.estado), ("código postal", e.cp)) if not (v or "").strip()]
    if faltan:
        raise DatosInvalidos("Faltan datos: " + ", ".join(faltan))
    if not (e.cp.isdigit() and len(e.cp) == 5):
        raise DatosInvalidos("El código postal debe tener 5 dígitos")
    digitos = "".join(ch for ch in c.telefono if ch.isdigit())
    if len(digitos) < 10:
        raise DatosInvalidos("El teléfono debe tener 10 dígitos")


class LiberarApartadosVencidos:
    """Cancela pedidos pendientes cuyo apartado venció y devuelve el stock."""

    def __init__(self, uow: UnidadTrabajo, reloj: Reloj):
        self.uow = uow
        self.reloj = reloj

    def ejecutar(self) -> int:
        ahora = self.reloj.ahora()
        n = 0
        for orden in self.uow.ordenes.pendientes_vencidas(ahora):
            cancelar_y_devolver(self.uow, orden)
            n += 1
        if n:
            self.uow.confirmar()
            log.info("Apartados vencidos liberados: %s", n)
        return n


def cancelar_y_devolver(uow: UnidadTrabajo, orden: Orden) -> None:
    orden.cancelar()
    if not orden.stock_liberado:
        for item in orden.items:
            uow.productos.devolver(item.producto_id, item.cantidad)
        orden.stock_liberado = True


class CrearPedido:
    def __init__(self, uow: UnidadTrabajo, reloj: Reloj, minutos_apartado: int = 15):
        self.uow = uow
        self.reloj = reloj
        self.minutos_apartado = minutos_apartado

    def ejecutar(self, lineas: list[LineaSolicitada], cliente: DatosCliente, envio: DatosEnvio,
                 usuario_id: Optional[int] = None, notas: Optional[str] = None) -> Orden:
        _validar_cliente(cliente, envio)
        LiberarApartadosVencidos(self.uow, self.reloj).ejecutar()
        cot = Cotizar(self.uow).ejecutar(lineas)
        try:
            for l in cot.lineas:
                if not self.uow.productos.apartar(l.producto_id, l.cantidad):
                    raise StockInsuficiente(f"Se acaba de agotar {l.nombre}")
            ahora = self.reloj.ahora()
            orden = Orden(
                folio=_nuevo_folio(),
                cliente_nombre=cliente.nombre.strip(),
                cliente_email=cliente.email.strip().lower(),
                cliente_telefono=cliente.telefono.strip(),
                envio_calle=envio.calle.strip(),
                envio_colonia=envio.colonia.strip(),
                envio_ciudad=envio.ciudad.strip(),
                envio_estado=envio.estado.strip(),
                envio_cp=envio.cp.strip(),
                envio_referencias=(envio.referencias or "").strip(),
                subtotal_centavos=cot.subtotal_centavos,
                envio_centavos=cot.envio_centavos,
                total_centavos=cot.total_centavos,
                usuario_id=usuario_id,
                notas=(notas or "").strip() or None,
                apartado_hasta=ahora + timedelta(minutes=self.minutos_apartado),
                creado_en=ahora,
                items=[ItemOrden(l.producto_id, l.nombre, l.precio_unitario_centavos, l.cantidad)
                       for l in cot.lineas],
            )
            self.uow.ordenes.agregar(orden)
            self.uow.confirmar()
        except Exception:
            self.uow.revertir()
            raise
        log.info("Pedido %s creado, total %s centavos", orden.folio, orden.total_centavos)
        return orden


def _nuevo_folio() -> str:
    # 10 caracteres sin letras confusas; también sirve como llave para rastrear sin cuenta.
    alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "SH-" + "".join(secrets.choice(alfabeto) for _ in range(10))


__all__ = [
    "LineaSolicitada", "Cotizacion", "Cotizar", "DatosCliente", "DatosEnvio", "CrearPedido",
    "LiberarApartadosVencidos", "cancelar_y_devolver", "CANCELADA",
]
