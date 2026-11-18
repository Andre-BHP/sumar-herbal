from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.infrastructure.database.connection import crear_tablas
from app.adapters.routes.productos_router import router as productos_router
from app.adapters.routes.usuarios_router import router as usuarios_router
from app.adapters.routes.ordenes_router import router as ordenes_router
from app.adapters.routes.chat_router import router as chat_router
import os

os.makedirs("imagenes", exist_ok=True)

app = FastAPI(
    title="Sumar Herbal API",
    description="Backend para e-commerce de productos naturistas Sumar Herbal",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/imagenes", StaticFiles(directory="imagenes"), name="imagenes")

@app.on_event("startup")
def startup():
    crear_tablas()

app.include_router(productos_router, prefix="/api")
app.include_router(usuarios_router, prefix="/api")
app.include_router(ordenes_router, prefix="/api")
app.include_router(chat_router, prefix="/api")

@app.get("/")
def root():
    return {"mensaje": "Sumar Herbal API funcionando", "version": "1.0.0"}

@app.get("/api/health")
def health():
    return {"status": "ok"}