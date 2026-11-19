"""Arma las dependencias concretas (base de datos, pasarelas, correo) a partir de la configuración."""
from __future__ import annotations

import logging
from dataclasses import dataclass, field
from datetime import datetime
from app.domain.tiempo import ahora_utc
from typing import Any

from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker

from app.adapters.limite import LimitadorIntentos
from app.config import Config
from app.infrastructure.correo.notificador import NotificadorCorreo
from app.infrastructure.database.conexion import crear_fabrica_sesiones, crear_motor
from app.infrastructure.pagos.paypal import PayPalREST
from app.infrastructure.pagos.simulado import PayPalSimulado
from app.infrastructure.pagos.stripe_pasarela import StripePasarela


class RelojSistema:
    def ahora(self) -> datetime:
        return ahora_utc()


@dataclass
class Contenedor:
    config: Config
    motor: Engine
    sesiones: sessionmaker
    paypal: Any
    stripe: Any
    notificador: Any
    reloj: Any = field(default_factory=RelojSistema)
    limitador: LimitadorIntentos = field(default_factory=lambda: LimitadorIntentos(5, 15 * 60))
    log_pagos: logging.Logger = field(default_factory=lambda: logging.getLogger("sumar.pagos"))


def crear_contenedor(config: Config) -> Contenedor:
    motor = crear_motor(config.database_url)
    return Contenedor(
        config=config,
        motor=motor,
        sesiones=crear_fabrica_sesiones(motor),
        paypal=PayPalSimulado() if config.pagos_simulados else
        PayPalREST(config.paypal_base, config.paypal_client_id, config.paypal_secret, config.paypal_webhook_id),
        stripe=StripePasarela(config.stripe_secreta, config.stripe_webhook_secret),
        notificador=NotificadorCorreo(config.smtp_host, config.smtp_puerto, config.smtp_usuario, config.smtp_password,
                                      config.correo_remitente, config.correo_tienda, config.url_sitio),
    )
