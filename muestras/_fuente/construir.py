"""Arma a.html, b.html y c.html autocontenidas: fuentes e imágenes incrustadas. Uso: python construir.py"""
import base64
import csv
import json
import re
from pathlib import Path

import plantas

AQUI = Path(__file__).resolve().parent
SALIDA = AQUI.parent
CSV = AQUI.parents[1] / "datos/productos.csv"

# foto en muestras/img -> slug en productos.csv
MUESTRA = {
    "microdosis-relax": "microdosis-relax", "ciclo-menstrual": "ciclo-menstrual",
    "revitalizador": "revitalizador-13-1", "antioxidante": "antioxidante-13-1",
    "cbd-100": "cannabidiol-full-spectrum-100mg", "cbd-1000": "cannabidiol-full-spectrum-1000mg",
    "aromazen-lavanda": "aromazen-lavanda-cbd", "aromazen-romero": "aromazen-romero-cbd",
}
filas = {r["slug"]: r for r in csv.DictReader(CSV.open(encoding="utf-8-sig")) if r["slug"]}
P = {}
for foto, slug in MUESTRA.items():
    r = filas[slug]
    img = base64.b64encode((SALIDA / f"img/{foto}.webp").read_bytes()).decode()
    P[foto] = {"n": r["nombre"], "p": int(r["precio_mxn"]), "l": r["linea"], "img": f"data:image/webp;base64,{img}"}

LINEAS = ["Microdosis", "Tinturas", "CBD", "Aromaterapia"]
TEXTOS = {
    "Microdosis": "Gotitas para tomar. En la mayoría, 10 después de cada alimento.",
    "Tinturas": "La serie 13+1, en gotero. Se toman 15 gotitas, 2 veces al día.",
    "CBD": "Cannabidiol Full Spectrum en gotero, de 100 mg y de 1000 mg.",
    "Aromaterapia": "Aromazen para la piel: canela, lavanda, menta y romero, con CBD.",
}
L = {}
for l in LINEAS:
    precios = [int(r["precio_mxn"]) for r in filas.values() if r["linea"] == l and r["precio_mxn"]]
    a, b = min(precios), max(precios)
    L[l] = {"t": TEXTOS[l], "c": len(precios), "r": f"${a}" if a == b else (f"${a} y ${b}" if len(precios) == 2 else f"${a} a ${b}")}

FICHA = filas["aromazen-lavanda-cbd"]
LEYENDA = "Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa."


def fuente(familia, archivo, peso):
    b = base64.b64encode((AQUI / f"fuentes/{archivo}").read_bytes()).decode()
    return f"@font-face{{font-family:'{familia}';font-weight:{peso};font-display:block;src:url(data:font/woff2;base64,{b}) format('woff2')}}"


FUENTES = {
    "a": [("Young Serif", "young-serif-400.woff2", "400"), ("Figtree", "figtree-400_700.woff2", "400 700")],
    "b": [("Alegreya", "alegreya-500_800.woff2", "500 800"), ("Alegreya Sans", "alegreya-sans-400.woff2", "400"), ("Alegreya Sans", "alegreya-sans-500.woff2", "500"), ("Alegreya Sans", "alegreya-sans-700.woff2", "700")],
    "c": [("Gabarito", "gabarito-500_900.woff2", "500 900"), ("Atkinson Hyperlegible Next", "atkinson-hyperlegible-next-400_700.woff2", "400 700")],
}

# Hoja del logo, redibujada. El dibujo apunta hacia arriba y gira alrededor de 0,0.
HOJA = "M26-317C0-270-78-225-78-150C-78-85-40-43 8-43C52-43 80-90 78-150C76-215 24-235 26-317Z"
HOJA_A = "M-26-240C-50-215-64-185-64-150C-64-115-50-88-30-72C-34-100-30-130-14-152C-20-125-14-88 12-62C28-60 36-70 34-84C32-130-12-170-10-228C-10-240-20-246-26-240Z"
HOJA_B = "M2-258C-2-200 50-150 56-90C70-110 68-160 56-190C44-220 22-235 14-258C12-266 2-266 2-258Z"


def marca(contorno="#401800", color=True, clase="marca"):
    hojas = [(0, "#12A5AB", "#83DDE4"), (90, "#95D600", "#EFF98A"), (180, "#F9EE00", "#FBF8A6"), (270, "#6040A0", "#8B74CC")]
    s = f'<svg class="{clase}" viewBox="-330 -330 660 660" aria-hidden="true">'
    for a, x, y in hojas:
        s += f'<g transform="rotate({a})"><path d="{HOJA}" fill="{contorno}"/><path d="{HOJA_A}" fill="{x if color else contorno}"/><path d="{HOJA_B}" fill="{y if color else contorno}"/></g>'
    s += f'<g fill="none" stroke="{contorno}" stroke-width="20" stroke-linecap="round">'
    for a in (0, 90, 180, 270):
        s += f'<path transform="rotate({a})" d="M-246-72A256 256 0 0 1-72-246"/>'
    return s + "</g></svg>"


CARRITO = (AQUI / "bolsa.js").read_text(encoding="utf-8")


def construir(d):
    t = (AQUI / f"{d}.html").read_text(encoding="utf-8").replace("@@BOLSA@@", CARRITO)
    datos = {
        "FUENTES": "".join(fuente(*f) for f in FUENTES[d]),
        "PRODUCTOS": json.dumps(P, ensure_ascii=False),
        "LINEAS": json.dumps(L, ensure_ascii=False),

        "HOJA": HOJA, "HOJA_A": HOJA_A, "HOJA_B": HOJA_B,
        "MARCA": marca(), "MARCA_CLARA": marca("#FFFFFF"),
        "F_NOMBRE": FICHA["nombre"], "F_PRECIO": FICHA["precio_mxn"], "F_DESC": FICHA["descripcion_propuesta"],
        "F_USO": FICHA["modo_de_uso"], "LEYENDA": LEYENDA,
        "LAVANDA": plantas.lavanda(), "LAVANDA_2": plantas.lavanda(11, 5), "CANAMO": plantas.canamo(),
        "PEND_0": plantas.pendiente(0), "PEND_1": plantas.pendiente(1),
    }
    for f, p in P.items():
        datos[f"IMG_{f}"] = p["img"]
    for l in LINEAS:
        for k, v in L[l].items():
            datos[f"L_{l}_{k}"] = str(v)
    t = re.sub(r"@@([\w-]+)@@", lambda m: datos[m.group(1)], t)
    (SALIDA / f"{d}.html").write_text(t, encoding="utf-8", newline="\n")
    print(d, round(len(t) / 1024), "KB")


if __name__ == "__main__":
    import sys
    for d in sys.argv[1:] or "abc":
        construir(d)
