from typing import List
from app.domain.entities.usuario import Usuario, RolUsuario
from app.domain.ports.usuario_repository import UsuarioRepository
import hashlib

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password: str, hashed: str) -> bool:
    return hashlib.sha256(password.encode()).hexdigest() == hashed

class RegistrarUsuario:
    def __init__(self, repo: UsuarioRepository):
        self.repo = repo

    def ejecutar(self, datos: dict) -> Usuario:
        existente = self.repo.obtener_por_email(datos["email"])
        if existente:
            raise ValueError("Ya existe un usuario con ese email")
        if len(datos["password"]) < 6:
            raise ValueError("La contraseña debe tener al menos 6 caracteres")
        usuario = Usuario(
            nombre=datos["nombre"],
            email=datos["email"],
            password_hash=hash_password(datos["password"]),
            telefono=datos.get("telefono"),
            direccion=datos.get("direccion"),
            rol=RolUsuario.CLIENTE
        )
        return self.repo.guardar(usuario)

class LoginUsuario:
    def __init__(self, repo: UsuarioRepository):
        self.repo = repo

    def ejecutar(self, email: str, password: str) -> Usuario:
        usuario = self.repo.obtener_por_email(email)
        if not usuario:
            raise ValueError("Credenciales incorrectas")
        if not usuario.activo:
            raise ValueError("Usuario desactivado")
        if not verify_password(password, usuario.password_hash):
            raise ValueError("Credenciales incorrectas")
        return usuario

class ObtenerPerfil:
    def __init__(self, repo: UsuarioRepository):
        self.repo = repo

    def ejecutar(self, id: int) -> Usuario:
        usuario = self.repo.obtener_por_id(id)
        if not usuario:
            raise ValueError(f"Usuario con id {id} no encontrado")
        return usuario

class ObtenerUsuarios:
    def __init__(self, repo: UsuarioRepository):
        self.repo = repo

    def ejecutar(self) -> List[Usuario]:
        return self.repo.obtener_todos()

class ActualizarUsuario:
    def __init__(self, repo: UsuarioRepository):
        self.repo = repo

    def ejecutar(self, id: int, datos: dict) -> Usuario:
        usuario = self.repo.obtener_por_id(id)
        if not usuario:
            raise ValueError(f"Usuario con id {id} no encontrado")
        if "nombre" in datos:
            usuario.nombre = datos["nombre"]
        if "telefono" in datos:
            usuario.telefono = datos["telefono"]
        if "direccion" in datos:
            usuario.direccion = datos["direccion"]
        if "activo" in datos:
            if datos["activo"]:
                usuario.activar()
            else:
                usuario.desactivar()
        return self.repo.actualizar(usuario)