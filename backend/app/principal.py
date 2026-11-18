"""Crea la aplicación FastAPI. `main.py` la expone para uvicorn."""
from __future__ import annotations

import asyncio
import contextlib
import logging
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.adapters.contenedor import Contenedor, crear_contenedor
from app.adapters.routes import admin, cuenta, pagos, tienda
from app.application.use_cases.checkout import LiberarApartadosVencidos
from app.config import Config, obtener_config
from app.domain.errores import (DatosInvalidos, NoAutorizado, NoEncontrado, PagoRechazado, Prohibido,
                                StockInsuficiente)
from app.infrastructure.repositories.sql import UnidadTrabajoSQL

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("sumar")

_CODIGOS = [(StockInsuficiente, 409), (DatosInvalidos, 400), (NoEncontrado, 404), (NoAutorizado, 401),
            (Prohibido, 403), (PagoRechazado, 402)]


def _liberar(c: Contenedor) -> None:
    sesion = c.sesiones()
    try:
        LiberarApartadosVencidos(UnidadTrabajoSQL(sesion), c.reloj).ejecutar()
    except Exception:  # noqa: BLE001 - el barrido nunca debe tumbar la app
        log.exception("Error al liberar apartados")
        sesion.rollback()
    finally:
        sesion.close()


async def _barrido(c: Contenedor) -> None:
    while True:
        await asyncio.sleep(60)
        await asyncio.to_thread(_liberar, c)


def crear_app(config: Optional[Config] = None, contenedor: Optional[Contenedor] = None, barrido: bool = True) -> FastAPI:
    config = config or obtener_config()
    config.validar()
    c = contenedor or crear_contenedor(config)

    @contextlib.asynccontextmanager
    async def ciclo(app: FastAPI):
        tarea = asyncio.create_task(_barrido(c)) if barrido else None
        yield
        if tarea:
            tarea.cancel()

    app = FastAPI(title="Sumar Herbal API", version="2.0.0", lifespan=ciclo,
                  docs_url=None if config.es_produccion else "/docs",
                  redoc_url=None, openapi_url=None if config.es_produccion else "/openapi.json")
    app.state.contenedor = c

    app.add_middleware(CORSMiddleware, allow_origins=config.cors_origenes, allow_credentials=False,
                       allow_methods=["GET", "POST", "PUT", "DELETE"], allow_headers=["Authorization", "Content-Type"],
                       max_age=600)

    @app.middleware("http")
    async def encabezados(request: Request, call_next):
        r = await call_next(request)
        r.headers.setdefault("X-Content-Type-Options", "nosniff")
        r.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        r.headers.setdefault("X-Frame-Options", "DENY")
        if config.es_produccion:
            r.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        return r

    for tipo, codigo in _CODIGOS:
        def manejador(request: Request, exc: Exception, codigo=codigo):
            return JSONResponse({"detail": str(exc)}, status_code=codigo)
        app.add_exception_handler(tipo, manejador)

    @app.exception_handler(RequestValidationError)
    async def validacion(request: Request, exc: RequestValidationError):
        errores = [{"campo": ".".join(str(x) for x in e["loc"][1:]), "mensaje": e["msg"]} for e in exc.errors()]
        return JSONResponse({"detail": "Revisa los datos enviados", "errores": errores}, status_code=422)

    for r in (tienda.router, pagos.router, cuenta.router, admin.router):
        app.include_router(r)

    media = Path(config.carpeta_media)
    media.mkdir(parents=True, exist_ok=True)
    app.mount("/media", StaticFiles(directory=media), name="media")

    @app.get("/api/salud")
    def salud():
        return {"estado": "ok"}

    return app
