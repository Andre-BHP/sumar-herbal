from __future__ import annotations

import jwt
from fastapi import APIRouter, Depends, HTTPException

from app.adapters.dependencias import contenedor, uow, usuario_actual
from app.adapters.esquemas import LoginEntrada, PedidoSalida, RefrescoEntrada, RegistroEntrada
from app.application.use_cases.cuentas import IniciarSesion, RegistrarUsuario
from app.application.use_cases.pedidos import MisPedidos
from app.domain.entities.usuario import Usuario
from app.domain.errores import NoAutorizado
from app.infrastructure.seguridad import cifrar_password, crear_tokens, leer_token, verificar_password

router = APIRouter(prefix="/api/cuenta", tags=["Cuenta"])


def _perfil(u: Usuario) -> dict:
    return {"id": u.id, "nombre": u.nombre, "email": u.email, "rol": u.rol, "telefono": u.telefono}


@router.post("/registro", status_code=201)
def registro(datos: RegistroEntrada, u=Depends(uow), c=Depends(contenedor)):
    usuario = RegistrarUsuario(u, cifrar_password).ejecutar(datos.nombre, str(datos.email), datos.password, datos.telefono)
    return {**crear_tokens(c.config.jwt_secret, usuario.id, usuario.rol), "usuario": _perfil(usuario)}


@router.post("/login")
def login(datos: LoginEntrada, u=Depends(uow), c=Depends(contenedor)):
    clave = f"login:{str(datos.email).lower()}"
    espera = c.limitador.bloqueado(clave)
    if espera:
        raise HTTPException(429, f"Demasiados intentos. Intenta de nuevo en {espera // 60 + 1} minutos",
                            headers={"Retry-After": str(espera)})
    try:
        usuario = IniciarSesion(u, verificar_password).ejecutar(str(datos.email), datos.password)
    except NoAutorizado:
        c.limitador.fallo(clave)
        raise
    c.limitador.exito(clave)
    return {**crear_tokens(c.config.jwt_secret, usuario.id, usuario.rol), "usuario": _perfil(usuario)}


@router.post("/refresh")
def refrescar(datos: RefrescoEntrada, u=Depends(uow), c=Depends(contenedor)):
    try:
        d = leer_token(c.config.jwt_secret, datos.refresh_token, "refresco")
    except jwt.PyJWTError:
        raise HTTPException(401, "Tu sesión venció. Inicia sesión de nuevo")
    usuario = u.usuarios.por_id(int(d["sub"]))
    if usuario is None or not usuario.activo:
        raise HTTPException(401, "Tu sesión no es válida")
    return {**crear_tokens(c.config.jwt_secret, usuario.id, usuario.rol), "usuario": _perfil(usuario)}


@router.get("/yo")
def yo(usuario: Usuario = Depends(usuario_actual)):
    return _perfil(usuario)


@router.get("/pedidos", response_model=list[PedidoSalida])
def mis_pedidos(usuario: Usuario = Depends(usuario_actual), u=Depends(uow)):
    return [PedidoSalida.de(o) for o in MisPedidos(u).ejecutar(usuario.id)]
