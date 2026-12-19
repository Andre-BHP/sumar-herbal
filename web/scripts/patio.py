"""Pasa la muestra D «El patio» (muestras/_fuente/patio) a la tienda real.

Copia los módulos 3D, convierte retratos, fotos quietas, logo y fuentes a archivos en public/, y
genera src/patio/patio.css y src/patio/cuerpo.ts a partir de pagina.html. Las piezas que dependen
de la base (precios, nombres, existencias) se arman en el servidor con src/patio/plantilla.ts.
Uso, desde web/: python scripts/patio.py
"""
import json, re, shutil, subprocess
from pathlib import Path
from PIL import Image

WEB = Path(__file__).resolve().parents[1]
R = WEB.parent
SRC = R / 'muestras/_fuente/patio'
DEST = WEB / 'src/patio'
PUB = WEB / 'public/img/patio'
DEST.mkdir(parents=True, exist_ok=True)
PUB.mkdir(parents=True, exist_ok=True)

for m in ['escena.js', 'frascos.js', 'plantas.js', 'fondos.js', 'tema.js', 'datos.js']:
    shutil.copyfile(SRC / m, DEST / m)
# Un canvas de semitono solo cuando la vitrina se acerca (en táctil nunca): menos lienzos en la página.
_g = (DEST / 'fondos.js').read_text('utf-8')
for _x, _y in [("lienzo.className = 'semitono'; caja.append(lienzo)", "lienzo.className = 'semitono'"),
               ("  async function preparar() {\n", "  async function preparar() {\n    if (!lienzo.isConnected) caja.append(lienzo)\n")]:
    assert _x in _g, _x
    _g = _g.replace(_x, _y)
(DEST / 'fondos.js').write_text(_g, 'utf-8', newline='\n')
# Etiquetas de los frascos con la Archivo de ancho variable (ver las fuentes abajo).
_f = (DEST / 'frascos.js').read_text('utf-8')
for _x, _y in [('px Archivo, "Archivo Narrow"', 'px "Archivo Etiqueta", "Archivo Narrow"'), ("'900 10px Archivo'", '\'900 10px "Archivo Etiqueta"\'')]:
    assert _x in _f, _x
    _f = _f.replace(_x, _y)
(DEST / 'frascos.js').write_text(_f, 'utf-8', newline='\n')
e = (DEST / 'escena.js').read_text('utf-8')
assert 'fijar: v => { fijo = v; medir() },' in e
# En la muestra el código corre como script (modo laxo); aquí es módulo estricto: sin globales implícitas.
viejo = 'relM = relieve.clone(); relM.repeat.set(0.16, 0.16), tono = manchas(), piedra = losas()'
assert viejo in e
e = e.replace(viejo, 'relM = relieve.clone(), tono = manchas(), piedra = losas(); relM.repeat.set(0.16, 0.16)')
e = e.replace('fijar: v => { fijo = v; medir() },', "destruir() { activo = false; cancelAnimationFrame(id); removeEventListener('resize', medir); renderer.dispose(); renderer.forceContextLoss() }, fijar: v => { fijo = v; medir() },")
# Rendimiento (2026-12-18): resolución y sombras más baratas; la escena ya baja la escala sola si va lenta.
for a, b in [("Math.min(devicePixelRatio || 1, movil ? 1.6 : 1.75)", "Math.min(devicePixelRatio || 1, movil ? 1.25 : 1.5)"),
             ("sol.shadow.mapSize.set(movil ? 2048 : 4096, movil ? 2048 : 4096)", "sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048)"),
             # Meta de fluidez: 30 cuadros en celular y 55 en escritorio. Si no llega, baja la resolución (hasta 0.6).
             ("lento > 1 / 34 && escala > 0.62", "lento > (movil ? 1 / 34 : 1 / 56) && escala > 0.62")]:
    assert a in e, a
    e = e.replace(a, b)
(DEST / 'escena.js').write_text('// Copia de muestras/_fuente/patio/escena.js hecha por scripts/patio.py (con destruir()).\n' + e, 'utf-8', newline='\n')

# Retratos de producto sobre transparente, mismo recorte que construir.py.
tam = {}
for f in sorted((SRC / 'retratos').glob('*.png')):
    im = Image.open(f).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 24)).getbbox())
    im.thumbnail((460, 560), Image.LANCZOS)
    im.save(PUB / f'{f.stem}.webp', 'WEBP', quality=82, method=6)
    tam[f.stem] = list(im.size)
(DEST / 'tamanos.json').write_text(json.dumps(tam, indent=1), 'utf-8')

# Imágenes fijas: las saca scripts/quietas.mjs de la tienda (día y noche); aquí solo si faltan.
for i, f in enumerate(sorted((SRC / 'quietas').glob('*.png'))):
    if not (PUB / f'quieta-{i}.webp').exists():
        Image.open(f).convert('RGB').save(PUB / f'quieta-{i}.webp', 'WEBP', quality=74, method=6)
for f in sorted(PUB.glob('quieta-*.webp')):
    if not f.stem.endswith('-800'):
        Image.open(f).resize((800, 500), Image.LANCZOS).save(f.with_name(f.stem + '-800.webp'), 'WEBP', quality=72, method=6)

logo = Image.open(R / 'fotos/originales/logo.png').convert('RGBA')
logo.thumbnail((360, 360))
logo.save(PUB / 'logo.webp', 'WEBP', quality=92, method=6)
logo.copy().resize((96, 96), Image.LANCZOS).save(PUB / 'logo-96.webp', 'WEBP', quality=90, method=6)  # barra e icono

FUENTES = {'YOUNG': 'young-serif-400.woff2', 'SWASHED': 'sansita-swashed-var.woff2', 'ARCHIVO': 'archivo-var.woff2'}
# Solo los caracteres latinos (español, signos y moneda): pesan la mitad y se ven igual.
from fontTools import subset as _sub
LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212'
# Archivo conserva el eje de ancho: las etiquetas de los frascos usan la versión condensada.
for n in FUENTES.values():
    _sub.main([str(SRC.parent / 'fuentes' / n), f'--unicodes={LATIN}', '--flavor=woff2', '--layout-features=*',
               f'--output-file={WEB / "public/fuentes" / n}'])
# El texto de la página usa Archivo de ancho normal (31 KB); la variable completa (84 KB, con el eje de ancho)
# queda como «Archivo Etiqueta» solo para las etiquetas condensadas que dibuja el 3D.
from fontTools.ttLib import TTFont as _TT
from fontTools.varLib import instancer as _inst
_a = _inst.instantiateVariableFont(_TT(WEB / 'public/fuentes/archivo-var.woff2'), {'wdth': 100})
_a.flavor = 'woff2'; _a.save(WEB / 'public/fuentes/archivo.woff2')

pag = (SRC / 'pagina.html').read_text('utf-8')
OSC = json.loads((SRC / 'oscuro.json').read_text('utf-8'))
tema_o = ';'.join(f'--{k}:{v}' for k, v in OSC['raiz'].items()) + ';' + ';'.join(f'--{k}:{v}' for k, v in OSC['paletas']['rojo'].items()) + ';' + ';'.join(
    f'--pm{i + 1}:{OSC["paletas"][n]["muro"]}' for i, n in enumerate(['rojo', 'rosa', 'sol', 'lila', 'naranja']))
css = pag.split('<style>', 1)[1].split('</style>', 1)[0]
for k, n in FUENTES.items():
    css = css.replace(f'@@{k}@@', f'/fuentes/{n}')
css = css.replace('@@TEMA_O@@', tema_o)
_viejo = '@font-face{font-family:Archivo;src:url(/fuentes/archivo-var.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}'
assert _viejo in css.replace('font-display:block', 'font-display:swap'), 'cambió la @font-face de Archivo'
css = css.replace('font-display:block', 'font-display:swap').replace(_viejo,
    '@font-face{font-family:Archivo;src:url(/fuentes/archivo.woff2) format("woff2");font-weight:100 900;font-display:swap}'
    '@font-face{font-family:"Archivo Etiqueta";src:url(/fuentes/archivo-var.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}')
# Lightning CSS (Next) junta font y font-stretch:100% en un atajo inválido y el navegador lo tira entero.
css = css.replace(';font-stretch:100%;', ';').replace('font-display:block', 'font-display:swap')  # el texto se ve desde el primer pintado
# --tinta2 se definía a sí misma; en la muestra el valor real lo pone oscuro.json. En claro: tinta al 72 %.
css = css.replace('--tinta2:var(--tinta2);', '--tinta2:color-mix(in srgb,var(--tinta) 72%,var(--papel));')
extra = (WEB / 'scripts/patio-extra.css').read_text('utf-8')
(DEST / 'patio.css').write_text('/* Generado por scripts/patio.py desde muestras/_fuente/patio/pagina.html. No editar a mano. */\n' + css.strip() + '\n' + extra, 'utf-8', newline='\n')

cuerpo = pag.split('<body>', 1)[1].split('<script>window.DATOS', 1)[0].strip()
# La barra, el pie y la bolsa son componentes de React comunes a toda la tienda; aquí queda la escena,
# los patios, el catálogo y la ficha. Los iconos van aparte, en el layout.
iconos = cuerpo[:cuerpo.index('</svg>\n<a class="salto"') + 6]
escena = cuerpo[cuerpo.index('<div class="escena"'):cuerpo.index('<header class="barra">')]
principal = cuerpo[cuerpo.index('<main>') + 6:cuerpo.index('</main>')]
ficha = cuerpo[cuerpo.index('<dialog id="ficha"'):cuerpo.index('<dialog id="bolsa"')]
ficha = ficha.replace('<dl class="hechos"></dl>', '<dl class="hechos"></dl><p><a class="enlace-ficha" data-enlace href="/catalogo">Ver la ficha completa</a></p>')
cuerpo = escena + principal + ficha
(DEST / 'cuerpo.ts').write_text('// Generado por scripts/patio.py desde muestras/_fuente/patio/pagina.html. No editar a mano.\nexport const CUERPO = ' + json.dumps(cuerpo, ensure_ascii=False) + '\nexport const ICONOS = ' + json.dumps(iconos, ensure_ascii=False) + '\n', 'utf-8', newline='\n')
(DEST / 'oscuro.json').write_text(json.dumps(OSC, ensure_ascii=False), 'utf-8')
print('patio:', len(tam), 'retratos,', len(css) // 1024, 'KB de CSS')
