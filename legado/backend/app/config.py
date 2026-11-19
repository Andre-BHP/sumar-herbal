"""Configuración leída de variables de entorno (ver .env.example)."""
from __future__ import annotations

import os
from dataclasses import dataclass, field
from functools import lru_cache

from dotenv import load_dotenv

load_dotenv()


def _lista(valor: str) -> list[str]:
    return [v.strip() for v in valor.split(",") if v.strip()]


@dataclass(frozen=True)
class Config:
    entorno: str = field(default_factory=lambda: os.getenv("ENTORNO", "desarrollo"))
    database_url: str = field(default_factory=lambda: os.getenv("DATABASE_URL", "sqlite:///./sumar_herbal.db"))
    jwt_secret: str = field(default_factory=lambda: os.getenv("JWT_SECRET", ""))
    cors_origenes: list[str] = field(default_factory=lambda: _lista(os.getenv("CORS_ORIGENES", "http://localhost:4200")))
    url_sitio: str = field(default_factory=lambda: os.getenv("URL_SITIO", "http://localhost:4200"))
    url_api: str = field(default_factory=lambda: os.getenv("URL_API", "http://localhost:8000"))
    carpeta_media: str = field(default_factory=lambda: os.getenv("CARPETA_MEDIA", "./media"))
    minutos_apartado: int = field(default_factory=lambda: int(os.getenv("MINUTOS_APARTADO", "15")))

    pagos_simulados: bool = field(default_factory=lambda: os.getenv("PAGOS_SIMULADOS", "0") == "1")
    paypal_modo: str = field(default_factory=lambda: os.getenv("PAYPAL_MODO", "sandbox"))
    paypal_client_id: str = field(default_factory=lambda: os.getenv("PAYPAL_CLIENT_ID", ""))
    paypal_secret: str = field(default_factory=lambda: os.getenv("PAYPAL_SECRET", ""))
    paypal_webhook_id: str = field(default_factory=lambda: os.getenv("PAYPAL_WEBHOOK_ID", ""))

    stripe_publicable: str = field(default_factory=lambda: os.getenv("STRIPE_LLAVE_PUBLICABLE", ""))
    stripe_secreta: str = field(default_factory=lambda: os.getenv("STRIPE_LLAVE_SECRETA", ""))
    stripe_webhook_secret: str = field(default_factory=lambda: os.getenv("STRIPE_WEBHOOK_SECRET", ""))

    smtp_host: str = field(default_factory=lambda: os.getenv("SMTP_HOST", ""))
    smtp_puerto: int = field(default_factory=lambda: int(os.getenv("SMTP_PUERTO", "587")))
    smtp_usuario: str = field(default_factory=lambda: os.getenv("SMTP_USUARIO", ""))
    smtp_password: str = field(default_factory=lambda: os.getenv("SMTP_PASSWORD", ""))
    correo_remitente: str = field(default_factory=lambda: os.getenv("CORREO_REMITENTE", ""))
    correo_tienda: str = field(default_factory=lambda: os.getenv("CORREO_TIENDA", ""))

    @property
    def es_produccion(self) -> bool:
        return self.entorno == "produccion"

    @property
    def paypal_base(self) -> str:
        return "https://api-m.paypal.com" if self.paypal_modo == "live" else "https://api-m.sandbox.paypal.com"

    def validar(self) -> None:
        if len(self.jwt_secret) < 32:
            raise RuntimeError("JWT_SECRET falta o tiene menos de 32 caracteres")
        if self.es_produccion and self.pagos_simulados:
            raise RuntimeError("PAGOS_SIMULADOS no se permite en producción")
        if self.es_produccion and "*" in self.cors_origenes:
            raise RuntimeError("CORS_ORIGENES no puede ser * en producción")


@lru_cache
def obtener_config() -> Config:
    return Config()
