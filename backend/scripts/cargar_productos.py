"""Carga o actualiza productos desde datos/productos.csv.

Uso (desde backend/):
    python -m scripts.cargar_productos ../datos/productos.csv
    python -m scripts.cargar_productos ../datos/productos.csv --actualizar   # también reescribe textos y precios

Solo se cargan filas con se_vende = si y precio. El stock solo se pone al crear el producto;
después se maneja desde la administración.
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path

from app.config import Config
from app.domain.entities.producto import LINEAS, Producto
from app.infrastructure.database.conexion import crear_fabrica_sesiones, crear_motor
from app.infrastructure.repositories.sql import UnidadTrabajoSQL

POR_CONFIRMAR = "POR CONFIRMAR"


def _texto(v: str) -> str:
    v = (v or "").strip()
    return "" if v == POR_CONFIRMAR else v


def leer(ruta: Path) -> list[dict]:
    with ruta.open(encoding="utf-8-sig", newline="") as f:
        filas = list(csv.DictReader(f))
    salida = []
    for i, r in enumerate(filas):
        if r.get("se_vende", "").strip().lower() != "si" or not r.get("precio_mxn", "").strip():
            continue
        if r["linea"] not in LINEAS:
            raise SystemExit(f"Fila {r['id']}: línea no válida '{r['linea']}'")
        salida.append({
            "slug": r["slug"].strip(),
            "nombre": r["nombre"].strip(),
            "linea": r["linea"].strip(),
            "precio_centavos": round(float(r["precio_mxn"]) * 100),
            "stock": int(r["stock"] or 0),
            "descripcion": _texto(r["descripcion_propuesta"]),
            "presentacion": _texto(r["presentacion"]),
            "ingredientes": _texto(r["ingredientes"]),
            "modo_uso": _texto(r["modo_de_uso"]),
            "objetivo": _texto(r["objetivo_bienestar"]),
            "imagen": f"/img/productos/{r['slug'].strip()}" if r.get("foto") else None,
            "posicion": i,
        })
    return salida


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("csv", type=Path)
    ap.add_argument("--actualizar", action="store_true")
    args = ap.parse_args()
    filas = leer(args.csv)
    motor = crear_motor(Config().database_url)
    with crear_fabrica_sesiones(motor)() as s:
        u = UnidadTrabajoSQL(s)
        creados = actualizados = 0
        for d in filas:
            p = u.productos.por_slug(d["slug"])
            if p is None:
                p = Producto(**d)
                p.validar()
                u.productos.agregar(p)
                creados += 1
            elif args.actualizar:
                for k, v in d.items():
                    if k != "stock":
                        setattr(p, k, v)
                p.validar()
                actualizados += 1
        u.confirmar()
    print(f"Productos creados: {creados}. Actualizados: {actualizados}. Filas válidas: {len(filas)}.")


if __name__ == "__main__":
    main()
