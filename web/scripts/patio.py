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
e = (DEST / 'escena.js').read_text('utf-8')
assert 'fijar: v => { fijo = v; medir() },' in e
# En la muestra el código corre como script (modo laxo); aquí es módulo estricto: sin globales implícitas.
viejo = 'relM = relieve.clone(); relM.repeat.set(0.16, 0.16), tono = manchas(), piedra = losas()'
assert viejo in e
e = e.replace(viejo, 'relM = relieve.clone(), tono = manchas(), piedra = losas(); relM.repeat.set(0.16, 0.16)')
e = e.replace('fijar: v => { fijo = v; medir() },', "destruir() { activo = false; cancelAnimationFrame(id); removeEventListener('resize', medir); renderer.dispose(); renderer.forceContextLoss() }, fijar: v => { fijo = v; medir() },")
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

for i, f in enumerate(sorted((SRC / 'quietas').glob('*.png'))):
    Image.open(f).convert('RGB').save(PUB / f'quieta-{i}.webp', 'WEBP', quality=74, method=6)

logo = Image.open(R / 'fotos/originales/logo.png').convert('RGBA')
logo.thumbnail((360, 360))
logo.save(PUB / 'logo.webp', 'WEBP', quality=92, method=6)

FUENTES = {'YOUNG': 'young-serif-400.woff2', 'SWASHED': 'sansita-swashed-var.woff2', 'ARCHIVO': 'archivo-var.woff2'}
for n in FUENTES.values():
    shutil.copyfile(SRC.parent / 'fuentes' / n, WEB / 'public/fuentes' / n)

pag = (SRC / 'pagina.html').read_text('utf-8')
OSC = json.loads((SRC / 'oscuro.json').read_text('utf-8'))
tema_o = ';'.join(f'--{k}:{v}' for k, v in OSC['raiz'].items()) + ';' + ';'.join(f'--{k}:{v}' for k, v in OSC['paletas']['rojo'].items()) + ';' + ';'.join(
    f'--pm{i + 1}:{OSC["paletas"][n]["muro"]}' for i, n in enumerate(['rojo', 'rosa', 'sol', 'lila', 'naranja']))
css = pag.split('<style>', 1)[1].split('</style>', 1)[0]
for k, n in FUENTES.items():
    css = css.replace(f'@@{k}@@', f'/fuentes/{n}')
css = css.replace('@@TEMA_O@@', tema_o)
# Lightning CSS (Next) junta font y font-stretch:100% en un atajo inválido y el navegador lo tira entero.
css = css.replace(';font-stretch:100%;', ';')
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
