from __future__ import annotations

from typing import Iterator, Optional

import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.adapters.contenedor import Contenedor
from app.domain.entities.usuario import Usuario
from app.infrastructure.repositories.sql import UnidadTrabajoSQL
from app.infrastructure.seguridad import leer_token

_bearer = HTTPBearer(auto_error=False)


def contenedor(request: Request) -> Contenedor:
    return request.app.state.contenedor


def uow(c: Contenedor = Depends(contenedor)) -> Iterator[UnidadTrabajoSQL]:
    sesion = c.sesiones()
    try:
        yield UnidadTrabajoSQL(sesion)
    finally:
        sesion.close()


def _usuario(cred: Optional[HTTPAuthorizationCredentials], c: Contenedor, u: UnidadTrabajoSQL) -> Optional[Usuario]:
    if cred is None:
        return None
    try:
        datos = leer_token(c.config.jwt_secret, cred.credentials, "acceso")
    except jwt.PyJWTError:
        raise HTTPException(401, "Tu sesión venció. Inicia sesión de nuevo")
    usuario = u.usuarios.por_id(int(datos["sub"]))
    if usuario is None or not usuario.activo:
        raise HTTPException(401, "Tu sesión no es válida")
    return usuario


def usuario_opcional(cred=Depends(_bearer), c: Contenedor = Depends(contenedor),
                     u: UnidadTrabajoSQL = Depends(uow)) -> Optional[Usuario]:
    return _usuario(cred, c, u)


def usuario_actual(usuario: Optional[Usuario] = Depends(usuario_opcional)) -> Usuario:
    if usuario is None:
        raise HTTPException(401, "Inicia sesión para continuar")
    return usuario


def solo_admin(usuario: Usuario = Depends(usuario_actual)) -> Usuario:
    # El rol se lee de la base en cada petición, no del token.
    if not usuario.es_admin:
        raise HTTPException(403, "Solo la administración puede hacer esto")
    return usuario


def ip_cliente(request: Request) -> str:
    reenviada = request.headers.get("x-forwarded-for", "")
    return reenviada.split(",")[0].strip() or (request.client.host if request.client else "desconocida")
