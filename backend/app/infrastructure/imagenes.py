"""Procesa la foto que sube la administración: recorta el margen, centra en lienzo cuadrado y exporta WebP en 3 tamaños."""
from __future__ import annotations

import io
import uuid
from pathlib import Path

from PIL import Image, ImageChops, ImageOps

TAMANOS = (320, 640, 1024)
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
    lado = int(max(img.size) * 1.12)
    lienzo = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    lienzo.paste(img, ((lado - img.width) // 2, (lado - img.height) // 2), img)

    carpeta.mkdir(parents=True, exist_ok=True)
    base = f"{slug}-{uuid.uuid4().hex[:8]}"
    for t in TAMANOS:
        lienzo.resize((t, t), Image.LANCZOS).save(carpeta / f"{base}-{t}.webp", "WEBP", quality=82, method=6)
    return base
