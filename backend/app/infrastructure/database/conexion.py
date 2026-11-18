from __future__ import annotations

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker

from app.infrastructure.database.tablas import mapear


def normalizar_url(url: str) -> str:
    # Railway entrega postgres:// o postgresql://; se usa el controlador psycopg 3.
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


def crear_motor(url: str) -> Engine:
    mapear()
    url = normalizar_url(url)
    if url.startswith("sqlite"):
        motor = create_engine(url, connect_args={"check_same_thread": False})

        @event.listens_for(motor, "connect")
        def _fk(dbapi_con, _):  # pragma: no cover - configuración de SQLite
            dbapi_con.execute("PRAGMA foreign_keys=ON")
        return motor
    return create_engine(url, pool_pre_ping=True, pool_size=5, max_overflow=5)


def crear_fabrica_sesiones(motor: Engine) -> sessionmaker:
    return sessionmaker(bind=motor, autoflush=True, expire_on_commit=False)
