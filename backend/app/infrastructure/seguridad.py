from __future__ import annotations

from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

ALGORITMO = "HS256"
RONDAS = 12
MINUTOS_ACCESO = 30
DIAS_REFRESCO = 7


def cifrar_password(password: str) -> str:
    # bcrypt solo usa los primeros 72 bytes.
    return bcrypt.hashpw(password.encode()[:72], bcrypt.gensalt(rounds=RONDAS)).decode()


def verificar_password(password: str, hash_guardado: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode()[:72], hash_guardado.encode())
    except ValueError:
        return False


def _token(secreto: str, sub: int, rol: str, tipo: str, duracion: timedelta) -> str:
    ahora = datetime.now(timezone.utc)
    return jwt.encode({"sub": str(sub), "rol": rol, "tipo": tipo, "iat": ahora, "exp": ahora + duracion},
                      secreto, algorithm=ALGORITMO)


def crear_tokens(secreto: str, usuario_id: int, rol: str) -> dict:
    return {
        "access_token": _token(secreto, usuario_id, rol, "acceso", timedelta(minutes=MINUTOS_ACCESO)),
        "refresh_token": _token(secreto, usuario_id, rol, "refresco", timedelta(days=DIAS_REFRESCO)),
        "token_type": "bearer",
    }


def leer_token(secreto: str, token: str, tipo: str) -> dict:
    """Lanza jwt.PyJWTError si el token no es válido."""
    datos = jwt.decode(token, secreto, algorithms=[ALGORITMO])
    if datos.get("tipo") != tipo:
        raise jwt.InvalidTokenError("Tipo de token incorrecto")
    return datos
