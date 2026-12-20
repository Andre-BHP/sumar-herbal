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
for _x, _y in [('px Archivo, "Archivo Narrow"', 'px "Archivo Etiqueta", "Archivo Narrow"'), ("'900 10px Archivo'", '\'900 10px "Archivo Etiqueta"\''),
               # Desodorante stick más real: la junta entre tapa y cuerpo se ve como ranura oscura, y el cuerpo
               # recibe la sombra de la tapa y de la rueda (antes se veía como una pieza blanca sin juntas).
               ("[0.2, 2.955], [0, 2.965]], 120), pl)",
                "[0.2, 2.955], [0, 2.965]], 120), pl); suma(torno([[R - 0.003, 2.226], [R - 0.003, 2.258]], 120), new T.MeshStandardMaterial({ color: 0x6d6f75, roughness: 0.8 }), 0, false); suma(torno([[R + 0.001, 0.29], [R + 0.001, 0.31]], 120), new T.MeshStandardMaterial({ color: 0xa9abb0, roughness: 0.7 }), 0, false); for (const o of g.children) if (o.material === pl) o.receiveShadow = true")]:
    assert _x in _f, _x
    _f = _f.replace(_x, _y)
# Gota del tema con el color del producto que se ve (patio-extra.css usa --gota-c).
_h = (DEST / 'tema.js').read_text('utf-8')
_x = "let punto = desde ?? { x: innerWidth / 2, y: innerHeight * 0.3 }, gota = null"
assert _x in _h
_h = _h.replace(_x, _x + "\n    const pa = document.querySelector('.paso.activo'), cg = pa && getComputedStyle(pa).getPropertyValue('--muro').trim(); cg ? raiz.style.setProperty('--gota-c', cg) : raiz.style.removeProperty('--gota-c')")
(DEST / 'tema.js').write_text(_h, 'utf-8', newline='\n')
(DEST / 'frascos.js').write_text(_f, 'utf-8', newline='\n')
e = (DEST / 'escena.js').read_text('utf-8')
assert 'fijar: v => { fijo = v; medir() },' in e
# En la muestra el código corre como script (modo laxo); aquí es módulo estricto: sin globales implícitas.
viejo = 'relM = relieve.clone(); relM.repeat.set(0.16, 0.16), tono = manchas(), piedra = losas()'
assert viejo in e
e = e.replace(viejo, 'relM = relieve.clone(), tono = manchas(), piedra = losas(); relM.repeat.set(0.16, 0.16)')
e = e.replace('fijar: v => { fijo = v; medir() },', "destruir() { activo = false; cancelAnimationFrame(id); removeEventListener('resize', medir); renderer.dispose(); renderer.forceContextLoss() }, fijar: v => { fijo = v; medir() },")
# Rendimiento (2026-12-18): resolución y sombras más baratas; la escena ya baja la escala sola si va lenta.
# Celular (2026-12-19): nitidez antes que efectos. Resolución hasta 2x (antes 1.25, se veía borroso en pantallas
# de 2.6x), sin MSAA (a esa densidad casi no se notan los dientes y es lo más caro en GPU de celular), desenfoque
# de profundidad con 10 muestras (antes 14) y etiquetas de los frascos a la misma resolución que en escritorio.
for a, b in [("Math.min(devicePixelRatio || 1, movil ? 1.6 : 1.75)", "Math.min(devicePixelRatio || 1, movil ? 2 : 1.5)"),
             ("{ type: T.HalfFloatType, samples: 4 }", "{ type: T.HalfFloatType, samples: movil ? 0 : 4 }"),
             ("const PUNTOS = movil ? 14 : 22", "const PUNTOS = movil ? 10 : 22"),
             ("movil ? 0.32 : 0.42", "0.42"),
             ("sol.shadow.mapSize.set(movil ? 2048 : 4096, movil ? 2048 : 4096)", "sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048)"),
             # Meta de fluidez: 30 cuadros en celular y 55 en escritorio. Si no llega, baja la resolución (hasta 0.6).
             ("lento > 1 / 34 && escala > 0.62", "lento > (movil ? 1 / 34 : 1 / 56) && escala > 0.62")]:
    assert a in e, a
    e = e.replace(a, b)
# Plantas: el vaivén se ve (antes 0.8 grados); dos ondas, una lenta como ráfaga.
for a, b in [("p.o.rotation.z = Math.sin(t * 0.0009 + p.f) * 0.014 * p.v; p.o.rotation.x = Math.cos(t * 0.0007 + p.f * 1.3) * 0.01 * p.v",
              "p.o.rotation.z = (Math.sin(t * 0.0011 + p.f) * 0.042 + Math.sin(t * 0.00031 + p.f * 2.3) * 0.03) * p.v; p.o.rotation.x = Math.cos(t * 0.0008 + p.f * 1.3) * 0.026 * p.v")]:
    assert a in e, a
    e = e.replace(a, b)
# Fluidez (2026-12-19): compileAsync solo recorre lo visible, así que los frascos y cuartos ocultos se compilaban
# al aparecer, a medio desplazamiento (GetProgramiv síncrono: más de 600 ms de tareas largas con CPU 4x).
# Se compila todo al arrancar, con los ocultos visibles un instante, sin congelar la página.
_v = "renderer.setRenderTarget(rt); const listo = Promise.all([renderer.compileAsync(escena, cam),"
assert _v in e
e = e.replace(_v, "renderer.setRenderTarget(rt); const ocultos = []; escena.traverse(o => { if (!o.visible) { ocultos.push(o); o.visible = true } }); const todo = renderer.compileAsync(escena, cam); ocultos.forEach(o => { o.visible = false }); const listo = Promise.all([todo,")
# Celular: el pase de sombras es la mitad de las llamadas de dibujo y se rehacía casi en cada cuadro al desplazar.
# Ahora se actualiza uno de cada tres cuadros (10 por segundo a 30 cuadros); los muros no se mueven y el vaivén
# de las plantas es lento, así que no se nota.
_v = "renderer.shadowMap.needsUpdate = sucio || (Math.abs(sMeta - s) > 0.004 && (!movil || cuadros % 2 === 0)) || cuadros % 4 === 0; sucio = false"
assert _v in e
e = e.replace(_v, "renderer.shadowMap.needsUpdate = movil ? ((sucio || Math.abs(sMeta - s) > 0.004) && cuadros % 3 === 0) || cuadros % 6 === 0 : sucio || Math.abs(sMeta - s) > 0.004 || cuadros % 4 === 0; if (!movil || cuadros % 3 === 0) sucio = false")
# Menos llamadas de dibujo (2026-12-19): muros, pisos, pedestales y escalones no se mueven. Se unen en una sola
# malla por material (un muro, un piso y un canto por cuarto): de unas 90 mallas a 15, en el pase normal y en el de
# sombras. Mismas geometrías y materiales, así que se ve igual; los colores de cada cuarto siguen cambiando.
_i = "import * as T from 'three'"
assert _i in e
e = e.replace(_i, _i + "\nimport { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'", 1)
_v = "  medir(); addEventListener('resize', medir)"
assert _v in e
e = e.replace(_v, """  {
    escena.updateMatrixWorld(true); const fijos = new Set(cuartos.flatMap(c => [c.muro, c.canto, c.piso])), grupos = new Map()
    escena.traverse(o => { if (o.isMesh && fijos.has(o.material)) { if (!grupos.has(o.material)) grupos.set(o.material, []); grupos.get(o.material).push(o) } })
    for (const [m, os] of grupos) {
      if (os.length < 2) continue
      const geo = mergeGeometries(os.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld)), false); if (!geo) continue
      os.forEach(o => { o.parent.remove(o); o.geometry.dispose() })
      const u = new T.Mesh(geo, m); u.castShadow = u.receiveShadow = true; escena.add(u)
    }
  }
""" + _v, 1)
# Precalentado (2026-12-19): compileAsync no cubre los materiales del pase de sombras (con planos de recorte), ni
# sube geometrías y texturas. Eso pasaba con el primer desplazamiento: tareas de 1 s con CPU 4x. Antes del primer
# cuadro se hace un pase de sombras con todo visible y se suben las texturas.
_v = ".then(() => { id = requestAnimationFrame(ciclo) })"
assert e.count(_v) == 1
e = e.replace(_v, ".then(() => { if (!activo) return; const ocultos = []; escena.traverse(o => { if (!o.visible) { ocultos.push(o); o.visible = true } if (o.isMesh) for (const m of [].concat(o.material)) for (const k of ['map', 'roughnessMap', 'bumpMap', 'normalMap', 'alphaMap']) if (m[k]) renderer.initTexture(m[k]) }); renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(rt); renderer.render(escena, cam); ocultos.forEach(o => { o.visible = false }); renderer.shadowMap.needsUpdate = true; id = requestAnimationFrame(ciclo) })")
(DEST / 'escena.js').write_text('// Copia de muestras/_fuente/patio/escena.js hecha por scripts/patio.py (con destruir()).\n' + e, 'utf-8', newline='\n')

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
