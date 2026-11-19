"""Crea (o actualiza) la cuenta de administración de prueba para las pruebas de recorrido.

Lee frontend/e2e/datos-prueba.json. Se niega a correr con ENTORNO=produccion.
Uso (desde backend/): python -m scripts.admin_prueba
"""
from __future__ import annotations

import json
from pathlib import Path

from app.config import Config
from app.domain.entities.usuario import ROL_ADMIN, Usuario
from app.infrastructure.database.conexion import crear_fabrica_sesiones, crear_motor
from app.infrastructure.repositories.sql import UnidadTrabajoSQL
from app.infrastructure.seguridad import cifrar_password

DATOS = Path(__file__).resolve().parents[2] / "frontend" / "e2e" / "datos-prueba.json"


def main() -> None:
    config = Config()
    if config.es_produccion:
        raise SystemExit("No se crea la cuenta de prueba en producción.")
    d = json.loads(DATOS.read_text(encoding="utf-8"))
    with crear_fabrica_sesiones(crear_motor(config.database_url))() as s:
        u = UnidadTrabajoSQL(s)
        usuario = u.usuarios.por_email(d["admin_email"])
        if usuario is None:
            u.usuarios.agregar(Usuario(nombre="Admin Prueba", email=d["admin_email"],
                                       password_hash=cifrar_password(d["admin_password"]), rol=ROL_ADMIN))
        else:
            usuario.password_hash = cifrar_password(d["admin_password"])
            usuario.rol = ROL_ADMIN
        u.confirmar()
    print("Cuenta de administración de prueba lista.")


if __name__ == "__main__":
    main()
