"""Casos de uso de pago con PayPal (Orders v2) y Stripe (Google Pay y tarjeta).

Reglas:
- el monto siempre es el total guardado en la orden, calculado en el servidor;
- la orden solo pasa a pagada cuando el proveedor confirma la captura y el monto coincide;
- todo es idempotente: capturar dos veces o recibir el mismo webhook dos veces no cambia nada.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass

from app.application.use_cases.checkout import cancelar_y_devolver
from app.domain.entities import pago as P
from app.domain.entities.orden import CANCELADA, PAGADA, PENDIENTE, Orden
from app.domain.entities.pago import EventoWebhook, Pago
from app.domain.errores import NoEncontrado, PagoRechazado
from app.domain.ports.repositorios import UnidadTrabajo
from app.domain.ports.servicios import (COMPLETADO, FALLIDO, REEMBOLSADO, EventoPago, Notificador, PasarelaPayPal,
                                        PasarelaStripe, Reloj)

MONEDA = "MXN"



def _orden_pagable(uow: UnidadTrabajo, folio: str, reloj: Reloj) -> Orden:
    orden = uow.ordenes.por_folio(folio, bloquear=True)
    if orden is None:
        raise NoEncontrado("Pedido no encontrado")
    if orden.estado != PENDIENTE:
        raise PagoRechazado(f"El pedido está {orden.estado}")
    if orden.apartado_vencido(reloj.ahora()):
        raise PagoRechazado("El apartado de tu pedido venció. Vuelve a intentarlo desde el carrito")
    return orden


class PagarConPayPal:
    def __init__(self, uow: UnidadTrabajo, paypal: PasarelaPayPal, reloj: Reloj):
        self.uow, self.paypal, self.reloj = uow, paypal, reloj

    def ejecutar(self, folio: str) -> str:
        orden = _orden_pagable(self.uow, folio, self.reloj)
        paypal_id = self.paypal.crear_orden(orden.folio, orden.total_centavos, MONEDA)
        self.uow.pagos.agregar(Pago(orden_id=orden.id, proveedor=P.PAYPAL, referencia=paypal_id,
                                    monto_centavos=orden.total_centavos, moneda=MONEDA))
        self.uow.confirmar()
        return paypal_id


@dataclass
class ResultadoPago:
    folio: str
    estado: str


class CapturarPayPal:
    def __init__(self, uow: UnidadTrabajo, paypal: PasarelaPayPal, notificador: Notificador, reloj: Reloj, log: logging.Logger):
        self.uow, self.paypal, self.notificador, self.reloj, self.log = uow, paypal, notificador, reloj, log

    def ejecutar(self, paypal_id: str) -> ResultadoPago:
        pago = self.uow.pagos.por_referencia(P.PAYPAL, paypal_id)
        if pago is None:
            raise NoEncontrado("Pago no encontrado")
        orden = self.uow.ordenes.por_id(pago.orden_id, bloquear=True)
        assert orden is not None
        if pago.estado == P.CAPTURADO:
            self.log.info("[PayPal] Captura repetida de %s; la orden %s ya está %s", paypal_id, orden.folio, orden.estado)
            return ResultadoPago(orden.folio, orden.estado)
        if orden.estado != PENDIENTE:
            raise PagoRechazado(f"El pedido está {orden.estado}")

        resultado = self.paypal.capturar(paypal_id)
        if not resultado.completada:
            pago.estado = P.FALLIDO
            pago.detalle = resultado.estado_proveedor
            self.uow.confirmar()
            raise PagoRechazado("PayPal no completó el pago")
        if resultado.monto_centavos != orden.total_centavos or resultado.moneda != MONEDA:
            pago.estado = P.MONTO_INCORRECTO
            pago.captura_id = resultado.captura_id
            pago.detalle = f"capturado {resultado.monto_centavos} {resultado.moneda}"
            self.uow.confirmar()
            self.log.error("[PayPal] Monto distinto en %s: esperado %s, capturado %s %s",
                           orden.folio, orden.total_centavos, resultado.monto_centavos, resultado.moneda)
            self.notificador.aviso_tienda("Pago con monto distinto", f"Revisar el pedido {orden.folio} en PayPal.")
            raise PagoRechazado("El monto pagado no coincide con el pedido")

        pago.estado = P.CAPTURADO
        pago.captura_id = resultado.captura_id
        pago.actualizado_en = self.reloj.ahora()
        orden.marcar_pagada(self.reloj.ahora())
        self.uow.confirmar()
        self.log.info("[PayPal] Orden %s pagada, captura %s, %s centavos", orden.folio, resultado.captura_id, resultado.monto_centavos)
        self.notificador.pago_confirmado(orden)
        return ResultadoPago(orden.folio, orden.estado)


class PagarConStripe:
    def __init__(self, uow: UnidadTrabajo, stripe: PasarelaStripe, reloj: Reloj):
        self.uow, self.stripe, self.reloj = uow, stripe, reloj

    def ejecutar(self, folio: str) -> str:
        orden = _orden_pagable(self.uow, folio, self.reloj)
        intento_id, client_secret = self.stripe.crear_intento(orden.folio, orden.total_centavos, MONEDA, orden.cliente_email)
        self.uow.pagos.agregar(Pago(orden_id=orden.id, proveedor=P.STRIPE, referencia=intento_id,
                                    monto_centavos=orden.total_centavos, moneda=MONEDA))
        self.uow.confirmar()
        return client_secret


class ProcesarEventoPago:
    """Webhooks de PayPal y Stripe ya verificados y traducidos a EventoPago."""

    def __init__(self, uow: UnidadTrabajo, notificador: Notificador, reloj: Reloj, log: logging.Logger):
        self.uow, self.notificador, self.reloj, self.log = uow, notificador, reloj, log

    def ejecutar(self, proveedor: str, evento: EventoPago) -> str:
        etiqueta = "[PayPal]" if proveedor == P.PAYPAL else "[Stripe]"
        if self.uow.eventos.existe(proveedor, evento.evento_id):
            self.log.info("%s Evento repetido %s", etiqueta, evento.evento_id)
            return "repetido"
        self.uow.eventos.agregar(EventoWebhook(proveedor, evento.evento_id, evento.tipo))
        pago = self.uow.pagos.por_referencia(proveedor, evento.referencia or "")
        if pago is None:
            self.uow.confirmar()
            self.log.warning("%s Evento %s sin pago conocido (ref %s)", etiqueta, evento.tipo, evento.referencia)
            return "ignorado"
        orden = self.uow.ordenes.por_id(pago.orden_id, bloquear=True)
        assert orden is not None
        ahora = self.reloj.ahora()
        resultado = "sin_cambios"

        if evento.tipo == COMPLETADO and pago.estado != P.CAPTURADO:
            monto_ok = evento.monto_centavos is None or (
                evento.monto_centavos == orden.total_centavos and (evento.moneda or MONEDA).upper() == MONEDA)
            if not monto_ok:
                pago.estado = P.MONTO_INCORRECTO
                pago.detalle = f"capturado {evento.monto_centavos} {evento.moneda}"
                self.notificador.aviso_tienda("Pago con monto distinto", f"Revisar el pedido {orden.folio}.")
                resultado = "monto_incorrecto"
            elif orden.estado == PENDIENTE:
                pago.estado = P.CAPTURADO
                pago.captura_id = evento.captura_id or pago.captura_id
                orden.marcar_pagada(ahora)
                resultado = "pagada"
            elif orden.estado == CANCELADA and orden.stock_liberado:
                if all(self.uow.productos.apartar(i.producto_id, i.cantidad) for i in orden.items):
                    pago.estado = P.CAPTURADO
                    orden.reactivar_por_pago(ahora)
                    resultado = "pagada"
                else:
                    self.uow.revertir()
                    self.uow.eventos.agregar(EventoWebhook(proveedor, evento.evento_id, evento.tipo))
                    pago = self.uow.pagos.por_referencia(proveedor, evento.referencia or "")
                    pago.estado = P.SIN_STOCK
                    self.notificador.aviso_tienda("Pago sin stock",
                                                  f"El pedido {orden.folio} se pagó después de vencer y ya no hay stock. Reembolsar.")
                    resultado = "sin_stock"
            pago.actualizado_en = ahora
        elif evento.tipo == FALLIDO and pago.estado == P.CREADO:
            pago.estado = P.FALLIDO
            resultado = "fallido"
        elif evento.tipo == REEMBOLSADO and pago.estado != P.REEMBOLSADO:
            pago.estado = P.REEMBOLSADO
            if orden.estado == PAGADA:
                cancelar_y_devolver(self.uow, orden)
            self.notificador.aviso_tienda("Reembolso", f"Se reembolsó el pedido {orden.folio}.")
            resultado = "reembolsado"

        self.uow.confirmar()
        self.log.info("%s Evento %s de %s: %s", etiqueta, evento.tipo, orden.folio, resultado)
        if resultado == "pagada":
            self.notificador.pago_confirmado(orden)
        return resultado
