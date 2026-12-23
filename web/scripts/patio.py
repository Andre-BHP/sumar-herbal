"""Pasa la muestra D «El patio» (muestras/_fuente/patio) a la tienda real.

Convierte retratos, fotos quietas, logo y fuentes a archivos en public/, y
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

# Los módulos (escena, frascos, plantas, fondos, tema, mancha, datos) salieron de la muestra y desde el 2026-12-23 se editan
# en src/patio: aquí ya no se generan.

# Retratos de producto sobre transparente, mismo recorte que construir.py.
tam = {}
for f in sorted((SRC / 'retratos').glob('*.png')):
    im = Image.open(f).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 24)).getbbox())
    # Versión para pantallas de 2x y más (catálogo y ficha en celular): el doble, hasta donde da el original.
    hd = im.copy(); hd.thumbnail((920, 1120), Image.LANCZOS)
    hd.save(PUB / f'{f.stem}-hd.webp', 'WEBP', quality=80, method=6)
    im.thumbnail((460, 560), Image.LANCZOS)
    im.save(PUB / f'{f.stem}.webp', 'WEBP', quality=82, method=6)
    tam[f.stem] = list(im.size)
    # Versión chica para las puertas de la portada (se ven de unos 45 px de ancho).
    mini = im.copy(); mini.thumbnail((240, 290), Image.LANCZOS)
    mini.save(PUB / f'{f.stem}-mini.webp', 'WEBP', quality=80, method=6)
(DEST / 'tamanos.json').write_text(json.dumps(tam, indent=1), 'utf-8')

# Imágenes fijas: las saca scripts/quietas.mjs de la tienda (día y noche); aquí solo si faltan.
for i, f in enumerate(sorted((SRC / 'quietas').glob('*.png'))):
    if not (PUB / f'quieta-{i}.webp').exists():
        Image.open(f).convert('RGB').save(PUB / f'quieta-{i}.webp', 'WEBP', quality=74, method=6)
for f in sorted(PUB.glob('quieta-*.webp')):
    if not f.stem.endswith(('-800', '-v')):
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
