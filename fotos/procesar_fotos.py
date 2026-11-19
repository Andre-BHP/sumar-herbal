"""Uniforma las fotos de producto para que parezcan del mismo estudio.

Pasos por foto:
1. Quita el fondo si la foto no trae transparencia (relleno desde los bordes).
2. Quita el pedestal de madera de los renders de la serie 13+1 y CBD.
3. Recorta al contenido, centra en un lienzo 4:5 con la misma altura y el mismo margen.
4. Agrega la misma sombra de contacto y una corrección leve de tono.
5. Exporta WebP y AVIF en 3 anchos a frontend/public/img/productos/{slug}-{ancho}.{ext}.

Uso: python fotos/procesar_fotos.py [foto.png ...]   (desde la raíz; sin argumentos procesa todas)
"""
from __future__ import annotations

import csv
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "fotos" / "originales"
DESTINO = RAIZ / "frontend" / "public" / "img" / "productos"
CSV = RAIZ / "datos" / "productos.csv"

LIENZO = (1200, 1500)          # 4:5
ALTO_OBJETO = 0.80             # el producto ocupa el 80 % del alto
BASE = 0.90                    # la base del producto queda al 90 % del alto
ANCHOS = (360, 720, 1080)

CON_PEDESTAL = {"antioxidante.png", "cannabidiol_100mg.png", "desparasitante.png", "inhibidor.png", "revitalizador.png"}
FONDO_OPACO = {"cannabidiol_1000mg.png": 40, "crema_corporal_250g.png": 26, "crema_corporal_500g.png": 26}


def quitar_fondo(img: Image.Image, tolerancia: int) -> Image.Image:
    """Relleno desde todo el borde: los píxeles conectados al borde y parecidos al fondo se vuelven transparentes."""
    rgb = img.convert("RGB")
    marca = (255, 0, 255)
    trabajo = rgb.copy()
    w, h = trabajo.size
    for x in range(0, w, 8):
        for y in (0, h - 1):
            if trabajo.getpixel((x, y)) != marca:
                ImageDraw.floodfill(trabajo, (x, y), marca, thresh=tolerancia)
    for y in range(0, h, 8):
        for x in (0, w - 1):
            if trabajo.getpixel((x, y)) != marca:
                ImageDraw.floodfill(trabajo, (x, y), marca, thresh=tolerancia)
    r, g, b = trabajo.split()
    es_marca = ImageChops.multiply(
        ImageChops.multiply(r.point(lambda v: 255 if v == 255 else 0), g.point(lambda v: 255 if v == 0 else 0)),
        b.point(lambda v: 255 if v == 255 else 0))
    alfa = ImageChops.invert(es_marca).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    salida = rgb.convert("RGBA")
    salida.putalpha(alfa)
    return salida


def anchos_por_fila(alfa: Image.Image) -> list[int]:
    binaria = alfa.point(lambda v: 255 if v > 128 else 0)
    w, h = binaria.size
    filas = []
    for y in range(h):
        caja = binaria.crop((0, y, w, y + 1)).getbbox()
        filas.append(caja[2] - caja[0] if caja else 0)
    return filas


def quitar_pedestal(img: Image.Image) -> Image.Image:
    """El pedestal es la parte más ancha. Desde abajo se sube mientras la fila siga siendo ancha;
    donde se angosta empieza el frasco."""
    img = img.crop(img.getchannel("A").getbbox())
    filas = anchos_por_fila(img.getchannel("A"))
    h = len(filas)
    maximo = max(filas)
    y = h - 1
    while y > h * 0.35 and filas[y] > maximo * 0.72:
        y -= 1
    corte = y - int(h * 0.006)
    img = img.crop((0, 0, img.width, max(1, corte)))
    img = img.crop(img.getchannel("A").getbbox())
    # Quita hojas sueltas a los lados: se conserva solo el ancho del cuerpo del frasco.
    alfa = img.getchannel("A")
    cuerpo = alfa.crop((0, int(img.height * 0.55), img.width, int(img.height * 0.9))).getbbox()
    if cuerpo:
        margen = int(img.width * 0.01)
        img = img.crop((max(0, cuerpo[0] - margen), 0, min(img.width, cuerpo[2] + margen), img.height))
    return img.crop(img.getchannel("A").getbbox())


def sombra(ancho: int) -> Image.Image:
    s = Image.new("L", (int(ancho * 1.5), int(ancho * 0.28)), 0)
    ImageDraw.Draw(s).ellipse((int(ancho * 0.18), int(ancho * 0.06), int(ancho * 1.32), int(ancho * 0.22)), fill=95)
    return s.filter(ImageFilter.GaussianBlur(ancho * 0.05))


def componer(img: Image.Image) -> Image.Image:
    img = img.crop(img.getchannel("A").getbbox())
    alto = int(LIENZO[1] * ALTO_OBJETO)
    ancho = round(img.width * alto / img.height)
    if ancho > LIENZO[0] * 0.86:  # productos anchos (ungüento): se limita por ancho
        ancho = int(LIENZO[0] * 0.86)
        alto = round(img.height * ancho / img.width)
    img = img.resize((ancho, alto), Image.LANCZOS)
    rgb = ImageEnhance.Contrast(ImageEnhance.Color(img.convert("RGB")).enhance(0.96)).enhance(1.04)
    rgb = rgb.convert("RGBA")
    rgb.putalpha(img.getchannel("A"))

    lienzo = Image.new("RGBA", LIENZO, (0, 0, 0, 0))
    base_y = int(LIENZO[1] * BASE)
    sm = sombra(ancho)
    capa = Image.new("RGBA", sm.size, (40, 24, 70, 255))
    capa.putalpha(sm)
    lienzo.alpha_composite(capa, ((LIENZO[0] - sm.width) // 2, base_y - sm.height // 2))
    lienzo.alpha_composite(rgb, ((LIENZO[0] - ancho) // 2, base_y - alto))
    return lienzo


def foto_a_slug() -> dict[str, str]:
    with CSV.open(encoding="utf-8-sig", newline="") as f:
        return {r["foto"]: r["slug"] for r in csv.DictReader(f) if r.get("foto") and r.get("slug")}


def main() -> None:
    import sys
    DESTINO.mkdir(parents=True, exist_ok=True)
    mapa = foto_a_slug()
    solo = set(sys.argv[1:])
    for nombre, slug in sorted(mapa.items()):
        if solo and nombre not in solo:
            continue
        img = Image.open(ORIGEN / nombre).convert("RGBA")
        if nombre in FONDO_OPACO:
            img = quitar_fondo(img, FONDO_OPACO[nombre])
        if nombre in CON_PEDESTAL:
            img = quitar_pedestal(img)
        final = componer(img)
        for w in ANCHOS:
            h = w * LIENZO[1] // LIENZO[0]
            chica = final.resize((w, h), Image.LANCZOS)
            chica.save(DESTINO / f"{slug}-{w}.webp", "WEBP", quality=80, method=6)
            chica.save(DESTINO / f"{slug}-{w}.avif", "AVIF", quality=55)
        print(f"{nombre} -> {slug}")


if __name__ == "__main__":
    main()
