from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Mapping, Optional

import pytest
from fastapi.testclient import TestClient

from app.adapters.contenedor import Contenedor
from app.config import Config
from app.domain.entities.producto import Producto
from app.domain.entities.usuario import ROL_ADMIN, Usuario
from app.domain.ports.servicios import EventoPago, ResultadoCaptura
from app.infrastructure.correo.notificador import NotificadorCorreo
from app.infrastructure.database.conexion import crear_fabrica_sesiones, crear_motor
from app.infrastructure.database.tablas import metadata
from app.infrastructure.repositories.sql import UnidadTrabajoSQL
from app.infrastructure.seguridad import cifrar_password
from app.principal import crear_app

SECRETO = "s" * 40

import app.infrastructure.seguridad as _seg
_seg.RONDAS = 4


class RelojFijo:
    def __init__(self):
        self.t = datetime(2026, 11, 17, 12, 0, 0)

    def ahora(self) -> datetime:
        return self.t

    def avanzar(self, minutos: int) -> None:
        self.t += timedelta(minutes=minutos)


class PayPalFalso:
    def __init__(self):
        self.ordenes: dict[str, int] = {}
        self.capturas = 0
        self.monto_forzado: Optional[int] = None
        self.rechazar = False
        self.eventos: list[EventoPago] = []

    def crear_orden(self, folio: str, monto_centavos: int, moneda: str) -> str:
        pid = f"PAYPAL-{len(self.ordenes) + 1}"
        self.ordenes[pid] = monto_centavos
        return pid

    def capturar(self, pid: str) -> ResultadoCaptura:
        self.capturas += 1
        if self.rechazar:
            return ResultadoCaptura(False, 0, "MXN", None, "DECLINED")
        monto = self.monto_forzado if self.monto_forzado is not None else self.ordenes[pid]
        return ResultadoCaptura(True, monto, "MXN", f"CAP-{pid}", "COMPLETED")

    def leer_webhook(self, encabezados: Mapping[str, str], cuerpo: bytes) -> Optional[EventoPago]:
        return self.eventos.pop(0) if self.eventos else None


class StripeFalso:
    def __init__(self):
        self.intentos: dict[str, int] = {}
        self.eventos: list[EventoPago] = []

    def crear_intento(self, folio: str, monto_centavos: int, moneda: str, email: str) -> tuple[str, str]:
        pi = f"pi_{len(self.intentos) + 1}"
        self.intentos[pi] = monto_centavos
        return pi, f"{pi}_secret"

    def leer_webhook(self, cuerpo: bytes, firma: str) -> Optional[EventoPago]:
        return self.eventos.pop(0) if self.eventos else None


@pytest.fixture
def entorno(tmp_path):
    config = Config(entorno="pruebas", database_url=f"sqlite:///{tmp_path / 'p.db'}", jwt_secret=SECRETO,
                    cors_origenes=["http://localhost:4200"], carpeta_media=str(tmp_path / "media"))
    motor = crear_motor(config.database_url)
    metadata.create_all(motor)
    c = Contenedor(config=config, motor=motor, sesiones=crear_fabrica_sesiones(motor), paypal=PayPalFalso(),
                   stripe=StripeFalso(), notificador=NotificadorCorreo("", 0, "", "", "", "tienda@ejemplo.mx", "http://x"),
                   reloj=RelojFijo(), log_pagos=logging.getLogger("pruebas.pagos"))
    with c.sesiones() as s:
        u = UnidadTrabajoSQL(s)
        for i, (nombre, linea, precio, stock, en_linea) in enumerate([
            ("Microdosis Relax", "Microdosis", 20000, 5, True),
            ("Aromazen Lavanda & CBD", "Aromaterapia", 18000, 3, True),
            ("Cannabidiol 100mg", "CBD", 45000, 4, False),
        ], start=1):
            u.productos.agregar(Producto(slug=f"p{i}", nombre=nombre, linea=linea, precio_centavos=precio, stock=stock,
                                         venta_en_linea=en_linea))
        u.usuarios.agregar(Usuario(nombre="Admin", email="admin@ejemplo.mx", password_hash=cifrar_password("clave-admin-123"),
                                   rol=ROL_ADMIN))
        u.configuracion.envio().gratis_desde_centavos = 100000
        u.confirmar()
    app = crear_app(config, c, barrido=False)
    with TestClient(app) as cliente:
        yield cliente, c


@pytest.fixture
def cliente(entorno):
    return entorno[0]


@pytest.fixture
def cont(entorno):
    return entorno[1]


DATOS_PEDIDO = {
    "cliente": {"nombre": "Ana Pérez", "email": "Ana@Ejemplo.mx", "telefono": "3312345678"},
    "envio": {"calle": "Av. Patria 100", "colonia": "Centro", "ciudad": "Zapopan", "estado": "Jalisco", "cp": "45100"},
}


def pedido(cliente, lineas, **extra):
    return cliente.post("/api/checkout/pedido", json={"lineas": lineas, **DATOS_PEDIDO, **extra})


def stock(cont, pid: int) -> int:
    with cont.sesiones() as s:
        return UnidadTrabajoSQL(s).productos.por_id(pid).stock


def token_admin(cliente) -> str:
    r = cliente.post("/api/cuenta/login", json={"email": "admin@ejemplo.mx", "password": "clave-admin-123"})
    return r.json()["access_token"]
