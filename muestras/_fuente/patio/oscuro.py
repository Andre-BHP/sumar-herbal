"""Tema oscuro: el contrario de cada color del claro.

Cada color se invierte en OKLCH: la luz pasa a 1 - L y el tono gira 180 grados
(el complementario); el croma se conserva hasta donde cabe en sRGB. Después se
ajusta la luz del texto, lo mínimo, hasta que cada pareja pase AA (4.5:1).

Uso: python oscuro.py  ->  escribe oscuro.json (lo leen construir.py y datos.js)
y contrastes-oscuro.md con la tabla de contrastes de los dos temas.
"""
import json, math, subprocess
from pathlib import Path

AQUI = Path(__file__).resolve().parent


def hex_rgb(h):
    h = h.lstrip('#'); return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def rgb_hex(c):
    return '#' + ''.join(f'{round(max(0, min(1, v)) * 255):02x}' for v in c)


def lin(v): return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
def gam(v): return v * 12.92 if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055


def a_oklch(h):
    r, g, b = [lin(v) for v in hex_rgb(h)]
    l = (0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b) ** (1 / 3)
    m = (0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b) ** (1 / 3)
    s = (0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b) ** (1 / 3)
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(A, B), math.degrees(math.atan2(B, A)) % 360


def de_oklch(L, C, H):
    A, B = C * math.cos(math.radians(H)), C * math.sin(math.radians(H))
    l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
    m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
    s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3
    rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s]
    return [gam(v) if v > 0 else 0 for v in rgb], all(-1e-4 <= v <= 1.0001 for v in rgb)


def en_gamut(L, C, H):
    while C > 0:
        c, ok = de_oklch(L, C, H)
        if ok: return rgb_hex(c)
        C -= 0.002
    return rgb_hex(de_oklch(L, 0, H)[0])


def contrario(h):
    L, C, H = a_oklch(h)
    # la luz se invierte dentro de [0.17, 0.96]: el negro puro cansa la vista
    return en_gamut(0.17 + (1 - L) * 0.79, C, (H + 180) % 360)


def lum(h): r, g, b = [lin(v) for v in hex_rgb(h)]; return 0.2126 * r + 0.7152 * g + 0.0722 * b
def ratio(a, b): x, y = sorted([lum(a), lum(b)]); return (y + 0.05) / (x + 0.05)


def asegura(fg, bg, minimo=4.5):
    """Mueve la luz del texto, lo mínimo, hasta pasar."""
    if ratio(fg, bg) >= minimo: return fg
    L, C, H = a_oklch(fg); arriba = lum(fg) > lum(bg)
    for _ in range(200):
        L = min(1, L + 0.005) if arriba else max(0, L - 0.005)
        fg = en_gamut(L, C, H)
        if ratio(fg, bg) >= minimo: return fg
    return '#ffffff' if arriba else '#000000'


d = json.loads(subprocess.run(['node', '--input-type=module', '-e', "const d=await import('./datos.js');console.log(JSON.stringify({P:d.PALETAS,L:d.LINEAS}))"], cwd=AQUI, check=True, capture_output=True, text=True, encoding='utf-8').stdout)

# Tokens de la página (los mismos nombres que :root en pagina.html)
RAIZ = {'papel': '#fff5ea', 'papel2': '#f7e6d8', 'tinta': '#34101c', 'tinta2': '#6d3f4d', 'cielo': '#f6c9b4', 'tarjeta': '#fffdfb',
        'pie': '#07545b', 'pie2': '#0e848c', 'pietexto': '#fff5ea', 'pieacento': '#ffc933', 'pieboton': '#74e3d5', 'piebtinta': '#0d3330'}
osc = {k: contrario(v) for k, v in RAIZ.items()}
osc['tinta'] = asegura(osc['tinta'], osc['papel'], 7); osc['tinta2'] = asegura(osc['tinta2'], osc['papel'])
osc['tinta2'] = asegura(osc['tinta2'], osc['papel2']); osc['tinta'] = asegura(osc['tinta'], osc['tarjeta'], 7)
osc['pietexto'] = asegura(osc['pietexto'], osc['pie'], 7); osc['pieacento'] = asegura(osc['pieacento'], osc['pie'], 3)
osc['piebtinta'] = asegura(osc['piebtinta'], osc['pieboton'])

pal = {}
for n, p in d['P'].items():
    q = {k: contrario(v) for k, v in p.items()}
    q['texto'] = asegura(q['texto'], q['fondo']); q['texto'] = asegura(q['texto'], q['muro'], 3)
    q['btinta'] = asegura(q['btinta'], q['boton'])
    pal[n] = q
cielos = {l['id']: contrario(l['cielo']) for l in d['L']}
pinturas = {l['id']: contrario(l.get('pintura', '#ffffff')) for l in d['L']}
(AQUI / 'oscuro.json').write_text(json.dumps({'raiz': osc, 'paletas': pal, 'cielos': cielos, 'pinturas': pinturas}, indent=1), encoding='utf-8')

f = ['# Contrastes de los dos temas', '', 'El oscuro es el contrario del claro: en OKLCH la luz pasa a 1 - L (dentro de 0.17 a 0.96, para no llegar al negro puro) y el tono gira 180 grados. '
     'Solo se movió la luz del texto cuando una pareja no pasaba AA. Lo genera `oscuro.py`.', '',
     '| Pareja | Claro | Oscuro | Colores del oscuro |', '|---|---|---|---|']
def fila(nombre, a, b, oa, ob): f.append(f'| {nombre} | {ratio(a, b):.2f} | {ratio(oa, ob):.2f} | `{oa}` sobre `{ob}` |')
fila('Tinta sobre papel', RAIZ['tinta'], RAIZ['papel'], osc['tinta'], osc['papel'])
fila('Tinta 2 sobre papel', RAIZ['tinta2'], RAIZ['papel'], osc['tinta2'], osc['papel'])
fila('Tinta 2 sobre papel 2', RAIZ['tinta2'], RAIZ['papel2'], osc['tinta2'], osc['papel2'])
fila('Tinta sobre tarjeta', RAIZ['tinta'], RAIZ['tarjeta'], osc['tinta'], osc['tarjeta'])
fila('Texto del pie', RAIZ['pietexto'], RAIZ['pie'], osc['pietexto'], osc['pie'])
fila('Botón del pie', RAIZ['piebtinta'], RAIZ['pieboton'], osc['piebtinta'], osc['pieboton'])
for n, p in d['P'].items():
    q = pal[n]
    fila(f'{n}: texto sobre fondo', p['texto'], p['fondo'], q['texto'], q['fondo'])
    fila(f'{n}: botón', p['btinta'], p['boton'], q['btinta'], q['boton'])
f += ['', 'El vidrio del letrero se mide aparte, en píxeles, contra la escena 3D que tiene detrás (`ver.mjs` y la medición de vidrio).']
(AQUI / 'contrastes-oscuro.md').write_text('\n'.join(f) + '\n', encoding='utf-8')
print('\n'.join(f))
