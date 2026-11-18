"""Crea la cuenta de administración o le da el rol a una cuenta existente.

Uso (desde backend/):
    python -m scripts.crear_admin correo@ejemplo.com "Nombre"

La contraseña se escribe en la terminal y no se muestra. No se guarda en ningún archivo.
"""
from __future__ import annotations

import getpass
import sys

from app.config import Config
from app.domain.entities.usuario import ROL_ADMIN, Usuario
from app.infrastructure.database.conexion import crear_fabrica_sesiones, crear_motor
from app.infrastructure.repositories.sql import UnidadTrabajoSQL
from app.infrastructure.seguridad import cifrar_password


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    email = sys.argv[1].strip().lower()
    nombre = sys.argv[2] if len(sys.argv) > 2 else "Administración"
    with crear_fabrica_sesiones(crear_motor(Config().database_url))() as s:
        u = UnidadTrabajoSQL(s)
        usuario = u.usuarios.por_email(email)
        if usuario:
            usuario.rol = ROL_ADMIN
            print("La cuenta ya existía; ahora es de administración.")
        else:
            password = getpass.getpass("Contraseña (mínimo 12 caracteres): ")
            if len(password) < 12 or password != getpass.getpass("Repite la contraseña: "):
                raise SystemExit("La contraseña no coincide o es muy corta.")
            u.usuarios.agregar(Usuario(nombre=nombre, email=email, password_hash=cifrar_password(password), rol=ROL_ADMIN))
            print("Cuenta de administración creada.")
        u.confirmar()


if __name__ == "__main__":
    main()
