"""Recorta los 8 frascos de la muestra desde fotos/originales (solo lectura) y los deja sin fondo ni pedestal."""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

R = Path(__file__).resolve().parents[2]
O, D = R / "fotos/originales", R / "muestras/img"
BASES = {  # contorno del frasco: (y donde empieza el recorte, puntos de la base)
    "revitalizador": (880, [(291, 1193), (295, 1215), (303, 1235), (312, 1248), (345, 1260), (380, 1266), (470, 1269), (540, 1266), (590, 1260), (615, 1248), (626, 1235), (634, 1215), (636, 1193)]),
    "antioxidante": (600, [(105, 1015), (108, 1025), (117, 1040), (124, 1055), (135, 1064), (160, 1069), (200, 1072), (260, 1075), (330, 1073), (380, 1069), (410, 1062), (422, 1050), (430, 1035), (436, 1015)]),
    "cannabidiol_100mg": (600, [(121, 1008), (124, 1022), (133, 1037), (141, 1049), (152, 1057), (185, 1063), (230, 1067), (290, 1069), (350, 1067), (395, 1062), (420, 1056), (436, 1045), (445, 1030), (451, 1008)]),
}
FOTOS = {
    "relax": "microdosis-relax", "ciclo_menstrual": "ciclo-menstrual",
    "revitalizador": "revitalizador", "antioxidante": "antioxidante",
    "cannabidiol_100mg": "cbd-100", "cannabidiol_1000mg": "cbd-1000",
    "aromazen_lavanda": "aromazen-lavanda", "aromazen_romero": "aromazen-romero",
}


def mascara_base(im, y0, pts):
    s = 4
    m = Image.new("L", (im.width * s, im.height * s), 0)
    poli = [(0, 0), (im.width, 0), (im.width, y0), (pts[-1][0], y0)] + pts[::-1] + [(pts[0][0], y0), (0, y0)]
    ImageDraw.Draw(m).polygon([(x * s, y * s) for x, y in poli], fill=255)
    return m.resize(im.size, Image.LANCZOS)


def componente_mayor(a):
    b = a.point(lambda v: 255 if v > 60 else 0)
    cx = b.getbbox()
    semilla = ((cx[0] + cx[2]) // 2, (cx[1] + cx[3]) // 2)
    ImageDraw.floodfill(b, semilla, 128)
    m = b.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(5))
    return ImageChops.multiply(a, m)


for nombre, salida in FOTOS.items():
    im = Image.open(O / f"{nombre}.png").convert("RGBA")
    a = im.getchannel("A")
    if nombre == "cannabidiol_1000mg":
        t = im.convert("RGB")
        for p in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)]:
            ImageDraw.floodfill(t, p, (255, 0, 255), thresh=36)
        r, g, b = t.split()
        fondo = ImageChops.multiply(ImageChops.multiply(r.point(lambda v: 255 * (v == 255)), g.point(lambda v: 255 * (v == 0))), b.point(lambda v: 255 * (v == 255)))
        a = ImageChops.invert(fondo).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(0.9))
    if nombre in BASES:
        a = ImageChops.multiply(a, mascara_base(im, *BASES[nombre]))
    a = componente_mayor(a)
    im.putalpha(a)
    im = im.crop(a.point(lambda v: 255 * (v > 30)).getbbox())
    if im.height > 1000:
        im = im.resize((round(im.width * 1000 / im.height), 1000), Image.LANCZOS)
    im.save(D / f"{salida}.webp", "WEBP", quality=88, method=6)
    print(salida, im.size)
