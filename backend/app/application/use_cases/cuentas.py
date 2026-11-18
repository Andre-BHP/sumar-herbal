from __future__ import annotations

from typing import Callable

from app.domain.entities.usuario import ROL_CLIENTE, Usuario
from app.domain.errores import DatosInvalidos, NoAutorizado
from app.domain.ports.repositorios import UnidadTrabajo

MIN_PASSWORD = 8


class RegistrarUsuario:
    def __init__(self, uow: UnidadTrabajo, cifrar: Callable[[str], str]):
        self.uow, self.cifrar = uow, cifrar

    def ejecutar(self, nombre: str, email: str, password: str, telefono: str | None = None) -> Usuario:
        email = email.strip().lower()
        if not nombre.strip():
            raise DatosInvalidos("El nombre es obligatorio")
        if len(password) < MIN_PASSWORD:
            raise DatosInvalidos(f"La contraseña debe tener al menos {MIN_PASSWORD} caracteres")
        if self.uow.usuarios.por_email(email):
            raise DatosInvalidos("Ya existe una cuenta con ese correo")
        u = Usuario(nombre=nombre.strip(), email=email, password_hash=self.cifrar(password),
                    rol=ROL_CLIENTE, telefono=telefono)
        self.uow.usuarios.agregar(u)
        self.uow.confirmar()
        return u


class IniciarSesion:
    def __init__(self, uow: UnidadTrabajo, verificar: Callable[[str, str], bool]):
        self.uow, self.verificar = uow, verificar

    def ejecutar(self, email: str, password: str) -> Usuario:
        u = self.uow.usuarios.por_email(email.strip().lower())
        # Mismo mensaje para correo inexistente y contraseña incorrecta.
        if u is None or not self.verificar(password, u.password_hash) or not u.activo:
            raise NoAutorizado("Correo o contraseña incorrectos")
        return u
