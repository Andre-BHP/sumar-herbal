"""Procesa la foto que sube la administración igual que fotos/procesar_fotos.py:
recorta el margen, centra en lienzo 4:5 con el producto al 80 % del alto y exporta AVIF y WebP en 3 anchos."""
from __future__ import annotations

import io
import uuid
from pathlib import Path

from PIL import Image, ImageChops, ImageOps

ANCHOS = (360, 720, 1080)
LIENZO = (1200, 1500)
MAX_BYTES = 8 * 1024 * 1024
FORMATOS = {"JPEG", "PNG", "WEBP"}


class ImagenInvalida(ValueError):
    pass


def _recortar_margen(img: Image.Image) -> Image.Image:
    if img.mode == "RGBA" and img.getchannel("A").getextrema()[0] < 255:
        caja = img.getchannel("A").getbbox()
    else:
        rgb = img.convert("RGB")
        fondo = Image.new("RGB", rgb.size, rgb.getpixel((0, 0)))
        dif = ImageChops.add(ImageChops.difference(rgb, fondo), ImageChops.difference(rgb, fondo), 2.0, -20)
        caja = dif.getbbox()
    return img.crop(caja) if caja else img


def procesar(datos: bytes, carpeta: Path, slug: str) -> str:
    """Devuelve el nombre base (sin tamaño ni extensión) de las imágenes generadas."""
    if len(datos) > MAX_BYTES:
        raise ImagenInvalida("La imagen pesa más de 8 MB")
    try:
        img = Image.open(io.BytesIO(datos))
        if img.format not in FORMATOS:
            raise ImagenInvalida("Usa una imagen JPG, PNG o WebP")
        img = ImageOps.exif_transpose(img).convert("RGBA")
    except (OSError, Image.DecompressionBombError) as e:
        raise ImagenInvalida("El archivo no es una imagen válida") from e

    img = _recortar_margen(img)
    alto = int(LIENZO[1] * 0.80)
    ancho = round(img.width * alto / img.height)
    if ancho > LIENZO[0] * 0.86:
        ancho = int(LIENZO[0] * 0.86)
        alto = round(img.height * ancho / img.width)
    img = img.resize((max(1, ancho), max(1, alto)), Image.LANCZOS)
    lienzo = Image.new("RGBA", LIENZO, (0, 0, 0, 0))
    base_y = int(LIENZO[1] * 0.90)
    lienzo.alpha_composite(img, ((LIENZO[0] - img.width) // 2, base_y - img.height))

    carpeta.mkdir(parents=True, exist_ok=True)
    base = f"{slug}-{uuid.uuid4().hex[:8]}"
    for w in ANCHOS:
        chica = lienzo.resize((w, w * LIENZO[1] // LIENZO[0]), Image.LANCZOS)
        chica.save(carpeta / f"{base}-{w}.webp", "WEBP", quality=80, method=6)
        chica.save(carpeta / f"{base}-{w}.avif", "AVIF", quality=55)
    return base
