"""Correos transaccionales por SMTP. Sin SMTP configurado, solo se registran en consola."""
from __future__ import annotations

import logging
import smtplib
import threading
from email.message import EmailMessage
from html import escape

from app.domain.entities.orden import Orden

log = logging.getLogger("sumar.correo")

LEYENDA = ("Este producto no es un medicamento. El consumo de este producto es responsabilidad "
           "de quien lo recomienda y de quien lo usa.")


def _pesos(c: int) -> str:
    return f"${c / 100:,.2f} MXN"


def _tabla(o: Orden) -> str:
    filas = "".join(
        f"<tr><td>{escape(i.nombre_producto)}</td><td align='center'>{i.cantidad}</td>"
        f"<td align='right'>{_pesos(i.subtotal_centavos)}</td></tr>" for i in o.items)
    return (f"<table cellpadding='6' style='border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px'>"
            f"{filas}<tr><td colspan='2'>Envío</td><td align='right'>{_pesos(o.envio_centavos)}</td></tr>"
            f"<tr><td colspan='2'><b>Total</b></td><td align='right'><b>{_pesos(o.total_centavos)}</b></td></tr></table>")


def _plantilla(titulo: str, cuerpo: str) -> str:
    return (f"<div style='max-width:560px;margin:auto;font-family:Arial,sans-serif;color:#1A1428'>"
            f"<h1 style='font-size:22px;color:#5A40A0'>{escape(titulo)}</h1>{cuerpo}"
            f"<p style='font-size:12px;color:#5c5470;margin-top:32px'>Sumar Herbal · Zapopan, Jalisco · "
            f"WhatsApp 33 1616 0675</p><p style='font-size:11px;color:#5c5470'>{LEYENDA}</p></div>")


class NotificadorCorreo:
    def __init__(self, host: str, puerto: int, usuario: str, password: str, remitente: str,
                 correo_tienda: str, url_sitio: str, en_hilo: bool = True):
        self.host, self.puerto, self.usuario, self.password = host, puerto, usuario, password
        self.remitente, self.correo_tienda, self.url_sitio, self.en_hilo = remitente, correo_tienda, url_sitio, en_hilo
        self.enviados: list[tuple[str, str]] = []

    def _enviar(self, para: str, asunto: str, html: str) -> None:
        self.enviados.append((para, asunto))
        if not self.host or not para:
            log.info("Correo sin SMTP configurado: '%s'", asunto)
            return

        def trabajo() -> None:
            msg = EmailMessage()
            msg["From"], msg["To"], msg["Subject"] = self.remitente, para, asunto
            msg.set_content("Abre este correo en un cliente que muestre HTML.")
            msg.add_alternative(html, subtype="html")
            try:
                with smtplib.SMTP(self.host, self.puerto, timeout=20) as s:
                    s.starttls()
                    if self.usuario:
                        s.login(self.usuario, self.password)
                    s.send_message(msg)
                log.info("Correo enviado: '%s'", asunto)
            except (smtplib.SMTPException, OSError) as e:
                log.error("No se pudo enviar el correo '%s': %s", asunto, e)

        if self.en_hilo:
            threading.Thread(target=trabajo, daemon=True).start()
        else:
            trabajo()

    def _enlace(self, o: Orden) -> str:
        return f"{self.url_sitio}/pedido/{o.folio}"

    def pago_confirmado(self, o: Orden) -> None:
        cuerpo = (f"<p>Hola {escape(o.cliente_nombre)}, recibimos tu pedido <b>{o.folio}</b> y tu pago. "
                  f"Te avisaremos cuando salga a paquetería.</p>{_tabla(o)}"
                  f"<p><a href='{self._enlace(o)}' style='color:#5A40A0'>Ver el estado de tu pedido</a></p>")
        self._enviar(o.cliente_email, f"Recibimos tu pedido {o.folio}", _plantilla("Gracias por tu compra", cuerpo))
        self.aviso_tienda(f"Pedido pagado {o.folio}", f"{o.cliente_nombre} pagó {_pesos(o.total_centavos)}.")

    def pedido_enviado(self, o: Orden) -> None:
        cuerpo = (f"<p>Hola {escape(o.cliente_nombre)}, tu pedido <b>{o.folio}</b> ya va en camino.</p>"
                  f"<p>Paquetería: <b>{escape(o.paqueteria or '')}</b><br>Número de guía: <b>{escape(o.guia or '')}</b></p>"
                  f"<p><a href='{self._enlace(o)}' style='color:#5A40A0'>Ver el estado de tu pedido</a></p>")
        self._enviar(o.cliente_email, f"Tu pedido {o.folio} va en camino", _plantilla("Tu pedido va en camino", cuerpo))

    def aviso_tienda(self, asunto: str, texto: str) -> None:
        self._enviar(self.correo_tienda, f"[Tienda] {asunto}", _plantilla(asunto, f"<p>{escape(texto)}</p>"))
