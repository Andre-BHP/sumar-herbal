"""Pasarela PayPal simulada para desarrollo y pruebas de recorrido sin credenciales.

Solo se activa con PAGOS_SIMULADOS=1 y nunca en producción (Config.validar lo impide).
Recorre el mismo caso de uso que PayPal real: crear orden, capturar, verificar monto.
"""
from __future__ import annotations

import logging
import uuid
from typing import Mapping, Optional

from app.domain.ports.servicios import EventoPago, ResultadoCaptura

log = logging.getLogger("sumar.paypal")


class PayPalSimulado:
    def __init__(self) -> None:
        self._ordenes: dict[str, int] = {}

    def crear_orden(self, folio: str, monto_centavos: int, moneda: str) -> str:
        pid = "SIM-" + uuid.uuid4().hex[:12].upper()
        self._ordenes[pid] = monto_centavos
        log.info("[PayPal] (simulado) Orden %s para %s por %s centavos", pid, folio, monto_centavos)
        return pid

    def capturar(self, paypal_orden_id: str) -> ResultadoCaptura:
        monto = self._ordenes.get(paypal_orden_id)
        if monto is None:
            return ResultadoCaptura(False, 0, "MXN", None, "NO_EXISTE")
        log.info("[PayPal] (simulado) Captura %s por %s centavos", paypal_orden_id, monto)
        return ResultadoCaptura(True, monto, "MXN", "CAP-" + paypal_orden_id, "COMPLETED")

    def leer_webhook(self, encabezados: Mapping[str, str], cuerpo: bytes) -> Optional[EventoPago]:
        return None
