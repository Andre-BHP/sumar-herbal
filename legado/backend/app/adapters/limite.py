"""Límite de intentos en memoria (una sola instancia). Suficiente para el inicio de sesión de una tienda pequeña."""
from __future__ import annotations

import threading
import time
from collections import defaultdict, deque


class LimitadorIntentos:
    def __init__(self, maximo: int, ventana_segundos: int):
        self.maximo, self.ventana = maximo, ventana_segundos
        self._intentos: dict[str, deque] = defaultdict(deque)
        self._candado = threading.Lock()

    def _limpiar(self, clave: str, ahora: float) -> deque:
        d = self._intentos[clave]
        while d and d[0] <= ahora - self.ventana:
            d.popleft()
        return d

    def bloqueado(self, clave: str) -> int:
        """Segundos que faltan para poder intentar de nuevo; 0 si no está bloqueado."""
        with self._candado:
            ahora = time.monotonic()
            d = self._limpiar(clave, ahora)
            if len(d) >= self.maximo:
                return int(d[0] + self.ventana - ahora) + 1
            return 0

    def fallo(self, clave: str) -> None:
        with self._candado:
            self._limpiar(clave, time.monotonic()).append(time.monotonic())

    def exito(self, clave: str) -> None:
        with self._candado:
            self._intentos.pop(clave, None)
