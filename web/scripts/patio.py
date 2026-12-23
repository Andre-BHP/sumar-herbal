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
# El semitono de los frascos era de punto grueso y parejo: no se reconocía el producto. Punto más fino y con contraste.
for _x, _y in [("CELDA = 7", "CELDA = 4"), ("v = (clara ? L : 1 - L) * 0.85 + 0.15,", "v = Math.min(1, Math.max(0, ((clara ? L : 1 - L) - 0.12) / 0.8)) ** 1.7 * 0.94 + 0.06,")]:
    assert _g.count(_x) == 1, _x
    _g = _g.replace(_x, _y)
# Las fotos se juntan en un lienzo de memoria: leerlas de la tarjeta de video detenía la página hasta 0.7 s.
_x = "f = fotos.getContext('2d');"
assert _g.count(_x) == 1
_g = _g.replace(_x, "f = fotos.getContext('2d', { willReadFrequently: true });")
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
# La mancha del cambio de tema se dibujaba en la página (300 ms trabados al entrar, por los desenfoques). Pasa a
# mancha.js y se dibuja en un worker; sin worker u OffscreenCanvas, en la página como antes.
_i = _h.index('// Mancha de extracto'); _j = _h.index('export function crearTema')
_m = _h[_i:_j]
for _x, _y in [("function crearMancha() {", "export async function crearMancha() {"),
               ("const c = document.createElement('canvas'), o = document.createElement('canvas'); c.width = c.height = o.width = o.height = S", "const c = nuevo(), o = nuevo()"),
               ("return { mancha: c.toDataURL(), orilla: o.toDataURL(), solido: rmin * 0.97 / S }",
                "const [mancha, orilla] = await Promise.all([c, o].map(x => x.convertToBlob ? x.convertToBlob() : new Promise(r => x.toBlob(r))))\n  return { mancha, orilla, solido: rmin * 0.97 / S }")]:
    assert _m.count(_x) == 1, _x
    _m = _m.replace(_x, _y)
(DEST / 'mancha.js').write_text("""// Sacado de tema.js por scripts/patio.py. Corre en mancha.worker.js; devuelve dos imágenes (Blob).
const TAU = Math.PI * 2, S = 512
const nuevo = () => {
  if (typeof document === 'undefined') return new OffscreenCanvas(S, S)
  const c = document.createElement('canvas'); c.width = c.height = S; return c
}

""" + _m.rstrip() + '\n', 'utf-8', newline='\n')
(DEST / 'mancha.worker.js').write_text("""import { crearMancha } from './mancha.js'
self.onmessage = async () => { try { self.postMessage(await crearMancha()) } catch { self.postMessage(null) } }
""", 'utf-8', newline='\n')
_h = _h[:_i] + """// La mancha se dibuja en un worker (mancha.js) para no trabar la página.
const enWorker = () => new Promise(r => {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return r(null)
  const w = new Worker(new URL('./mancha.worker.js', import.meta.url)), fin = m => { w.terminate(); r(m) }
  w.onmessage = e => fin(e.data); w.onerror = () => fin(null); w.postMessage(0)
})
async function pedirMancha() {
  const m = (await enWorker().catch(() => null)) ?? (await (await import('./mancha.js')).crearMancha()); if (!m) return null
  return { mancha: URL.createObjectURL(m.mancha), orilla: URL.createObjectURL(m.orilla), solido: m.solido }
}

""" + _h[_j:]
for _x, _y in [("const LLAVE = 'sumar-tema', TAU = Math.PI * 2, S = 512", "const LLAVE = 'sumar-tema'"),
               ("lista ??= crearMancha()", "lista ??= pedirMancha()"),
               ("const m = reduce() ? null : (lista ?? crearMancha()); lista = null", "const m = reduce() ? null : await (lista ?? pedirMancha()); lista = null"),
               ("orilla?.remove(); gota?.remove(); corriendo = false;", "orilla?.remove(); gota?.remove(); corriendo = false; if (m) { URL.revokeObjectURL(m.mancha); URL.revokeObjectURL(m.orilla) }")]:
    assert _h.count(_x) == 1, _x
    _h = _h.replace(_x, _y)
# Texturas de los frascos: con pausas, y las que se leen de vuelta en memoria (leerlas de la tarjeta de video detiene la página).
for _x, _y in [("pinta(c.getContext('2d'), n); return c }", "pinta(c.getContext('2d', { willReadFrequently: n === 256 }), n); return c }"),
               ("function superficies() {\n  if (SUP) return SUP", "export async function superficies(pausa) {\n  if (SUP) return"),
               ("  // papel: fibras finas", "  await pausa()\n  // papel: fibras finas"),
               ("  // huellas y polvo", "  await pausa()\n  // huellas y polvo"),
               ("  SUP = { piel: normalDe(piel, 2.2), fibra: normalDe(fibra, 1.6), huella }\n  return SUP", "  await pausa(); const nPiel = normalDe(piel, 2.2); await pausa()\n  SUP = { piel: nPiel, fibra: normalDe(fibra, 1.6), huella }"),
               ("const S = superficies(), huella", "const S = SUP, huella")]:
    assert _f.count(_x) == 1, _x
    _f = _f.replace(_x, _y)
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
# Sin tarjeta de video de verdad (3D por software, a uno o dos cuadros) no se abre: se queda la imagen fija.
for a, b in [("powerPreference: 'high-performance'", "powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true"),
             ("Math.min(devicePixelRatio || 1, movil ? 1.6 : 1.75)", "Math.min(devicePixelRatio || 1, movil ? 2 : 1.5)"),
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
# Arranque sin congelar (2026-12-21). Con el primer toque la página se quedaba trabada (2.6 s seguidos en celular):
# three.js esperaba de forma síncrona a que la tarjeta de video compilara los reflejos (PMREM) y las sombras, y
# las texturas y las plantas se hacían en una sola tarea. Ahora crearPatio es asíncrona: esos programas se
# compilan en paralelo (KHR_parallel_shader_compile) y lo demás se reparte con respiro(). El resultado es el mismo.
def cambia(viejo, nuevo, veces=1):
    global e
    assert e.count(viejo) == veces, (e.count(viejo), viejo)
    e = e.replace(viejo, nuevo)
cambia("function entorno(renderer) {", """// Marcas para medir el arranque (scripts/medir/entrada.mjs).
const marca = n => performance.mark('patio:' + n)
// Cede el hilo si ya se usaron 8 ms, para que la página siga respondiendo mientras se arma el patio.
let ultimo = 0
// Mientras la persona desplaza, el armado no le manda nada nuevo a la tarjeta de video: la página la necesita entera.
// Se ve la imagen fija del patio y el 3D sigue armándose en cuanto se detiene (lo avisa puente.ts).
let mueve = false
export const desplaza = si => { mueve = si }
const calma = async () => { while (mueve) await new Promise(r => setTimeout(r, 50)) }
const respiro = async () => {
  if (mueve) await calma()
  else if (performance.now() - ultimo < 8) return
  await (globalThis.scheduler?.yield ? scheduler.yield() : new Promise(r => setTimeout(r)))
  ultimo = performance.now()
}

// Espera, sin detener la página, a que la tarjeta de video termine lo pendiente. Una consulta síncrona (uniformes,
// cambio de tamaño) con la cola llena congela la página hasta que se vacía.
const gpuLibre = async renderer => {
  const gl = renderer.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush()
  for (let k = 0; f && k < 500 && !gl.isContextLost(); k++) {
    await new Promise(r => setTimeout(r, 4)); const e = gl.clientWaitSync(f, 0, 0)
    if (e === gl.ALREADY_SIGNALED || e === gl.CONDITION_SATISFIED || e === gl.WAIT_FAILED) break
  }
  gl.deleteSync(f); await calma(); ultimo = performance.now()
}
// La primera consulta de uniformes de cada programa es síncrona: se hace una por una, con la cola vacía.
const alista = async renderer => { await gpuLibre(renderer); for (const p of [...renderer.info.programs]) { p.getUniforms(); p.getAttributes(); await respiro() } }

// Ruido de valor en capas, el mismo de aplanado() y manchas(), con las posiciones ya calculadas por columna.
async function ruido(N, defs, r) {
  const v = new Float64Array(N * N)
  const capas = defs.map(([q, a]) => [q, a, new Float32Array(q * q).map(() => r())])
  for (const [q, a, g] of capas) {
    await respiro(); const i0 = new Uint16Array(N), i1 = new Uint16Array(N), f = new Float64Array(N)
    for (let x = 0; x < N; x++) { const u = x / N * q, i = Math.floor(u); i0[x] = i % q; i1[x] = (i + 1) % q; f[x] = suave(u - i) }
    for (let y = 0; y < N; y++) {
      const A = i0[y] * q, B = i1[y] * q, fw = f[y]
      for (let x = 0; x < N; x++) { const p = i0[x], s = i1[x], fu = f[x]; v[y * N + x] += a * mezcla(mezcla(g[A + p], g[A + s], fu), mezcla(g[B + p], g[B + s], fu), fw) }
    }
  }
  return v
}

async function entorno(renderer) {""")
cambia("const pm = new T.PMREMGenerator(renderer), r = pm.fromScene(s, 0.02).texture; pm.dispose(); return r", """const pm = new T.PMREMGenerator(renderer)
  // Los materiales del filtro son internos de three (versión fija en package.json); si cambian, se compila como antes.
  if (pm._setSize && pm._allocateTargets) {
    pm._setSize(256); const prueba = pm._allocateTargets(), g = new T.Group(), c = new T.PerspectiveCamera()
    // Con la geometría del propio filtro: sus atributos cambian el programa.
    for (const m of [pm._ggxMaterial, pm._blurMaterial]) if (m && pm._lodMeshes[0]) g.add(new T.Mesh(pm._lodMeshes[0].geometry, m))
    g.add(new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ name: 'PMREM.Background', side: T.BackSide, depthWrite: false, depthTest: false })))
    renderer.setRenderTarget(prueba); const listos = [renderer.compileAsync(g, c), renderer.compileAsync(s, c)]; renderer.setRenderTarget(null)
    await Promise.all(listos); await alista(renderer); prueba.dispose()
  }
  const r = pm.fromScene(s, 0.02).texture; pm.dispose(); return r""")
for n, defs, sem, col in [(512, '[[4, 0.35], [11, 0.3], [32, 0.2], [128, 0.22]]', 7, 'Math.min(255, v * 240)'),
                          (256, '[[3, 0.55], [7, 0.3], [19, 0.15]]', 11, '214 + v * 41')]:
    cambia(f"""im = c.createImageData(N, N), r = PL.azar({sem}), capas = []
  for (const [q, a] of {defs}) {{ const g = new Float32Array(q * q).map(() => r()); capas.push([q, a, g]) }}
""", f"""im = c.createImageData(N, N), ru = await ruido(N, {defs}, PL.azar({sem}))
""")
    cambia(f"""    let v = 0
    for (const [q, a, g] of capas) {{
      const u = x / N * q, w = y / N * q, i = Math.floor(u), j = Math.floor(w), fu = suave(u - i), fw = suave(w - j), G = (p, k) => g[((k + q) % q) * q + ((p + q) % q)]
      v += a * mezcla(mezcla(G(i, j), G(i + 1, j), fu), mezcla(G(i, j + 1), G(i + 1, j + 1), fu), fw)
    }}
    const k = (y * N + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = {col}""",
           f"""    const v = ru[y * N + x], k = (y * N + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = {col}""")
for _x in ['aplanado', 'manchas']: cambia(f"\nfunction {_x}() {{", f"\nasync function {_x}() {{")
cambia("import { frasco, materiales, etiqueta }", "import { frasco, materiales, superficies, etiqueta }")
cambia("export function crearPatio(", "export async function crearPatio(")
# Los reflejos se compilan mientras se arma lo demás; se esperan justo antes de crear los frascos.
cambia("const env = entorno(renderer); escena.environment = env;", "const envListo = entorno(renderer);")
cambia("  const mats = materiales(env, !movil)", "  marca('reflejos'); const env = await envListo; marca('frascos'); escena.environment = env\n  const mats = materiales(env, !movil)")
cambia("const relieve = aplanado(), relM = relieve.clone(), tono = manchas(), piedra = losas();",
       "marca('piezas'); await respiro(); const relieve = await aplanado(), relM = relieve.clone(); await respiro(); const tono = await manchas(); await respiro(); const piedra = losas(); await respiro(); await superficies(respiro); await respiro();")
for l in ['Tinturas: palmas', 'Cuidado personal:', 'CBD: cáñamo', 'Aromaterapia: lavanda']:
    cambia(f"    // {l}", f"    await respiro()\n    // {l}")
cambia("  // Pedestal, frasco y rótulo pintado en el muro de sol.\n  cuartos.forEach((c, i) => {", "  // Pedestal, frasco y rótulo pintado en el muro de sol.\n  for (const [i, c] of cuartos.entries()) {\n    await respiro()")
cambia("rot.rotation.y = P / 2 - MED; c.g.add(rot)\n  })", "rot.rotation.y = P / 2 - MED; c.g.add(rot)\n  }")
cambia("  cuartos.forEach((c, i) => {\n    FILAS.forEach(f =>", "  for (const c of cuartos) {\n    await respiro()\n    FILAS.forEach(f =>")
cambia("c.items = ps.map(p => { const f = frasco(p.tipo, mats); c.gr.add(f); return { p, f, t: 0, meta: 0, sobre: 0, sitio: null, desde: null } })",
       "c.items = []; for (const p of ps) { await respiro(); const f = frasco(p.tipo, mats); c.gr.add(f); c.items.push({ p, f, t: 0, meta: 0, sobre: 0, sitio: null, desde: null }) }")
cambia("else it.sitio = sitios[k++]; vistazo(it, it === ini) })", "else it.sitio = sitios[k++] })\n    for (const it of c.items) { await respiro(); vistazo(it, it === ini) }")
cambia("c.meta.copy(muroDe(ini.p, c)); pintar(c, true)\n  })", "c.meta.copy(muroDe(ini.p, c)); pintar(c, true)\n  }\n  await respiro()")
# setPixelRatio y setSize rehacían el lienzo dos veces; así, una.
cambia("\n  medir(); addEventListener('resize', medir)", "\n  marca('medir'); await gpuLibre(renderer); medir(); addEventListener('resize', medir)")
cambia("renderer.setPixelRatio(q); renderer.setSize(W, A, false)", "renderer.setDrawingBufferSize(W, A, q)")
# Sombras: los mismos materiales que three crea por dentro (uno para todo y uno por cada material con recorte), pero
# puestos a mano para compilarlos en paralelo. Después, en tareas aparte: texturas, sombras y el primer cuadro.
import re as _re
_n = len(_re.findall(r"  renderer\.setRenderTarget\(rt\); const ocultos = \[\].*?id = requestAnimationFrame\(ciclo\) \}\)\n", e)); assert _n == 1, _n
e = _re.sub(r"  renderer\.setRenderTarget\(rt\); const ocultos = \[\].*?id = requestAnimationFrame\(ciclo\) \}\)\n", lambda _: """  // pronto: ya se puede dibujar. Antes, activar() y tema() solo guardan el estado (dibujar compilaría de golpe).
  let muerto = false, pronto = false
  await respiro()
  const sombraDe = new Map(), LADO = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide }
  const gS = new T.Group(), texturas = new Set(), mallas = []
  escena.traverse(o => { if (o.isMesh) mallas.push(o) })
  for (const o of mallas) {
    const m = o.material; if (Array.isArray(m)) continue
    for (const k of ['map', 'roughnessMap', 'bumpMap', 'normalMap', 'alphaMap']) if (m[k]) texturas.add(m[k])
    if (!o.castShadow) continue
    const clave = m.clippingPlanes?.length ? m : 'todo'
    if (!sombraDe.has(clave)) {
      const d = new T.MeshDepthMaterial(); d.side = m.shadowSide ?? LADO[m.side]; d.map = m.map; d.alphaMap = m.alphaMap; d.alphaTest = m.alphaTest
      d.clipShadows = m.clipShadows; d.clippingPlanes = m.clippingPlanes; d.clipIntersection = m.clipIntersection
      sombraDe.set(clave, d); gS.add(new T.Mesh(o.geometry, d))
    }
    o.customDepthMaterial = sombraDe.get(clave)
  }
  const compila = (que, camara, meta, destino = rt) => { renderer.setRenderTarget(destino); const p = renderer.compileAsync(que, camara, meta); renderer.setRenderTarget(null); return p }
  const listo = (async () => {
    // De un material a la vez: mandar todos juntos llena la cola de la tarjeta de video y detiene la página.
    marca('compila'); const espera = [], enVuelo = [], vistos = new Set()
    // Seis a la vez: con todos en fila, los programas de la propia página esperaban detrás medio segundo.
    const turno = async () => { enVuelo.push(espera.at(-1)); if (enVuelo.length > 5) await enVuelo.shift(); await gpuLibre(renderer) }
    for (const o of mallas) {
      const k = [].concat(o.material).map(m => m.uuid) + '|' + o.receiveShadow + '|' + Object.keys(o.geometry.attributes)
      if (vistos.has(k)) continue
      vistos.add(k); const suelta = new T.Mesh(o.geometry, o.material); suelta.receiveShadow = o.receiveShadow
      const n = renderer.info.programs.length; espera.push(compila(suelta, cam, escena))
      await (renderer.info.programs.length > n ? turno() : respiro())
     ; if (muerto) return
    }
    for (const o of gS.children) { espera.push(compila(o, sol.shadow.camera, escena)); await turno(); if (muerto) return }
    for (const [m, d] of [[mAo, rtAo], [mFin, null]]) { pase.material = m; espera.push(compila(eP, cP, null, d)) }
    await Promise.all(espera); marca('texturas')
    for (const t of texturas) { renderer.initTexture(t); await gpuLibre(renderer); if (muerto) return } // una por una: juntas ocupaban la tarjeta 0.7 s y la página esperaba
    marca('uniformes'); await alista(renderer); if (muerto) return
    marca('pase')
    // Un pase con todo visible sube geometrías y sombras; el siguiente cuadro ya es el normal.
    await respiro(); if (muerto) return
    const ocultos = []; escena.traverse(o => { if (!o.visible) { ocultos.push(o); o.visible = true } })
    renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(rt); renderer.render(escena, cam); renderer.setRenderTarget(null)
    ocultos.forEach(o => { o.visible = false }); renderer.shadowMap.needsUpdate = true
    marca('espera'); await gpuLibre(renderer); if (muerto) return
    marca('listo'); pronto = true; if (activo) id = requestAnimationFrame(ciclo)
  })()
""", e)
cambia("destruir() { activo = false;", "destruir() { muerto = true; activo = false;")
cambia("activo = true; previo = 0; id = requestAnimationFrame(ciclo) }", "activo = true; previo = 0; if (pronto) id = requestAnimationFrame(ciclo) }")
cambia("sucio = true; if (activo) { colocar(0);", "sucio = true; if (activo && pronto) { colocar(0);")
# Más cuadros sin cambiar la imagen (2026-12-22).
# 1. Desenfoque: cada pixel hacía 22 muestras aunque nada a su alrededor estuviera desenfocado. Dos pases chicos guardan
#    el mayor desenfoque de cada bloque de 16 pixeles y sus vecinos; el pase final se detiene en la primera muestra que
#    ya no puede aportar (su peso sería cero). La cuenta es la misma.
cambia("const FINAL = `", """const BLOQUE = `
precision highp float; varying vec2 v; uniform sampler2D prof; uniform float cerca,lejos,foco,apert;
float coc(float p){float d=cerca*lejos/(lejos-p*(lejos-cerca)),k=(d-foco)/d*apert;return abs(clamp(k>0.?k*.5:k*1.1,-1.,1.));}
void main(){ivec2 t=textureSize(prof,0),b=ivec2(gl_FragCoord.xy)*16;float a=1.,z=0.;
  for(int y=0;y<16;y++)for(int x=0;x<16;x++){float d=texelFetch(prof,min(b+ivec2(x,y),t-1),0).x;a=min(a,d);z=max(z,d);}
  gl_FragColor=vec4(ceil(max(coc(a),coc(z))*255.)/255.);
}`
const VECINOS = `
precision highp float; varying vec2 v; uniform sampler2D bloque; uniform int alcance;
void main(){ivec2 t=textureSize(bloque,0),b=ivec2(gl_FragCoord.xy);float m=0.;
  for(int y=-alcance;y<=alcance;y++)for(int x=-alcance;x<=alcance;x++)m=max(m,texelFetch(bloque,clamp(b+ivec2(x,y),ivec2(0),t-1),0).x);
  gl_FragColor=vec4(m);
}`
const FINAL = `""")
cambia("uniform float cerca,lejos,foco,apert,asp,t,velo; uniform vec3 sol;", "uniform float cerca,lejos,foco,apert,asp,t,velo; uniform vec3 sol; uniform sampler2D tope;")
cambia("float w=1.; float g=az(gl_FragCoord.xy)*6.283;\n  for(int i=1;i<MUESTRAS;i++){float f=sqrt(float(i)/float(MUESTRAS)),a=", "float w=1.; float g=az(gl_FragCoord.xy)*6.283,mx=texelFetch(tope,ivec2(v*vec2(textureSize(prof,0)))/16,0).x;\n  for(int i=1;i<MUESTRAS;i++){float f=sqrt(float(i)/float(MUESTRAS)); if(f-.12>=mx)break; float a=")
cambia("float k=smoothstep(f-.12,f+.12,cq); s+=una(q)*k;w+=k;}", "float k=smoothstep(f-.12,f+.12,cq); if(k>0.){s+=una(q)*k;w+=k;}}")
cambia("  const rtAo = new T.WebGLRenderTarget(4, 4)\n", """  const rtAo = new T.WebGLRenderTarget(4, 4)
  const chico = { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }, rtB = new T.WebGLRenderTarget(4, 4, chico), rtV = new T.WebGLRenderTarget(4, 4, chico)
""")
cambia("ao: { value: rtAo.texture },", "ao: { value: rtAo.texture }, bloque: { value: rtB.texture }, tope: { value: rtV.texture }, alcance: { value: 2 },")
cambia("  const pase = new T.Mesh(new T.PlaneGeometry(2, 2), mFin)", """  const mBloque = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: BLOQUE, uniforms: u, depthTest: false, depthWrite: false })
  const mVecinos = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: VECINOS, uniforms: u, depthTest: false, depthWrite: false })
  const pase = new T.Mesh(new T.PlaneGeometry(2, 2), mFin)""")
cambia("rtAo.setSize(w >> 1, h >> 1);", "rtAo.setSize(w >> 1, h >> 1); rtB.setSize(Math.ceil(w / 16), Math.ceil(h / 16)); rtV.setSize(Math.ceil(w / 16), Math.ceil(h / 16)); u.alcance.value = Math.ceil(0.022 * h / 16 + 0.1);")
cambia("    pase.material = mFin; renderer.setRenderTarget(null); renderer.render(eP, cP)\n", "    pase.material = mBloque; renderer.setRenderTarget(rtB); renderer.render(eP, cP); pase.material = mVecinos; renderer.setRenderTarget(rtV); renderer.render(eP, cP)\n    pase.material = mFin; renderer.setRenderTarget(null); renderer.render(eP, cP)\n")
cambia("[[mAo, rtAo], [mFin, null]]", "[[mAo, rtAo], [mBloque, rtB], [mVecinos, rtV], [mFin, null]]")
# 2. Vidrio: para que deje pasar la luz, three dibuja la escena opaca otra vez. Lo que se ve a través del ámbar va a la
#    mitad de resolución (detrás del vidrio ya es borroso).
cambia("renderer.localClippingEnabled = true", "renderer.localClippingEnabled = true; renderer.transmissionResolutionScale = 0.5")
# Cambiar de resolución rehace el lienzo y detiene la página: se espera a que pasen 0.7 s sin movimiento (antes, 14
# cuadros: entre un deslizamiento y otro subía y volvía a bajar cada vez).
cambia("quietud = mueve ? 0 : quietud + 1", "quietud = mueve ? 0 : quietud + 1; if (mueve) movido = t; const calma = t - movido > 700")
cambia("if (reposo !== quietud > 14 && escala < 1) { reposo = quietud > 14; medir() }", "if (reposo !== calma && escala < 1) { reposo = calma; medir() }")
cambia("  let par = 0\n", "  let par = 0, movido = 0\n")
# Si la tarjeta de video va atrasada, mandarle otro cuadro detiene la página hasta que se desocupe (tareas de 100 a
# 240 ms al desplazar en celular). Se pone una marca al final de cada cuadro y no se dibuja otro hasta que la alcance:
# se pierde ese cuadro, pero la página sigue respondiendo.
cambia("    if (quietud > 14 && ++par % 2) return\n    paso(t)\n", """    if (quietud > 14 && ++par % 2) return
    paso(t); valla = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush()
""")
cambia("    id = requestAnimationFrame(ciclo)\n    const mueve", """    id = requestAnimationFrame(ciclo)
    if (valla) { if (gl.getSyncParameter(valla, gl.SYNC_STATUS) !== gl.SIGNALED && t - previo < 400) return; gl.deleteSync(valla); valla = null }
    const mueve""")
cambia("  let par = 0, movido = 0\n", "  let par = 0, movido = 0, valla = null; const gl = renderer.getContext()\n")
# En celular las sombras se dibujan en una tarea aparte, después del cuadro: juntas pasaban de 50 ms con CPU 4x. Una
# cámara que no ve nada hace que three solo rehaga las sombras.
cambia("    dibujar(t)\n    if (!quieto && !fijo", """    const aparte = movil && !fijo && renderer.shadowMap.needsUpdate && cuadros > 1; if (aparte) renderer.shadowMap.needsUpdate = false
    dibujar(t); if (aparte) setTimeout(sombras)
    if (!quieto && !fijo""")
cambia("  function paso(t) {", """  const nada = new T.PerspectiveCamera(1, 1, 0.01, 0.02), rtN = new T.WebGLRenderTarget(1, 1); nada.position.set(0, 5000, 0); nada.lookAt(0, 6000, 1); nada.updateMatrixWorld()
  function sombras() {
    if (!activo) return
    renderer.shadowMap.needsUpdate = true; escena.matrixWorldAutoUpdate = false; renderer.setRenderTarget(rtN); renderer.render(escena, nada); renderer.setRenderTarget(null); escena.matrixWorldAutoUpdate = true
  }
  function paso(t) {""")
# cede(n): la página acaba de cambiar (se cruzó un patio o se tocó algo); el 3D le deja esos cuadros.
cambia("    if (valla) {", "    if (cedidos > 0) { cedidos--; return }\n    if (valla) {")
cambia("  let par = 0, movido = 0, valla = null;", "  let par = 0, movido = 0, valla = null, cedidos = 0;")
cambia("    listo, ir: v => { sMeta = v },", "    listo, ir: v => { sMeta = v }, cede: () => { if (movil) cedidos = 1 },")
# En celular el nombre del patio quedaba detrás del frasco y de las plantas («Microdos», «Cuidado per...»): sube en el muro.
cambia("h = v ? 3.75 :", "h = v ? Math.min(H[i] - al * e / 2 - 0.3, 4.8) :")
# En escritorio el nombre salía cortado por la orilla izquierda («Aromaterapia») y el frasco tapaba «personal».
cambia("(v ? 0.5 : 1.04) * (c.l.rotulo ? 0.86 : 1)", "(v ? 0.5 : 0.9) * (c.l.rotulo ? 0.86 : 1)")
cambia("Math.min(H[i] - al * e / 2 - 0.35, 5.15 - al * e / 2)", "Math.min(H[i] - al * e / 2 - 0.3, 5.45 - al * e / 2)")
# De noche el contrario del blanco es negro y el nombre no se leía en el muro oscuro: se pinta de cal clara.
cambia("noche ? oscuro.pinturas[c.l.id]", "noche ? (c.l.pintura ? oscuro.pinturas[c.l.id] : '#e9dfd2')")
# En pantallas casi cuadradas (tableta acostada) el nombre y los frascos se salían por la izquierda: se abre el lente
# para que quepa el mismo ancho que en una pantalla 3:2.
cambia("cam.position.copy(ojo); cam.fov = fov;", "if (!vertical && cam.aspect < 1.5) fov = 360 / P * Math.atan(Math.tan(fov * P / 360) * 1.5 / cam.aspect)\n    cam.position.copy(ojo); cam.fov = fov;")
# Muro de cal mate: el mapa de rugosidad dejaba zonas brillantes que se veían como manchas en bloques.
cambia("roughness: 0.94, roughnessMap: relieve, bumpMap: relieve", "roughness: 1, bumpMap: relieve")
# Puntitos blancos en los bordes: donde el desenfoque es chico solo 1 o 2 muestras caían dentro del radio. Ahora el disco
# se ajusta al radio que pide el bloque, con 10 muestras cuando menos, y lo que está a foco no se toca.
cambia(";\n  for(int i=1;i<MUESTRAS;i++){float f=sqrt(float(i)/float(MUESTRAS)); if(f-.12>=mx)break; float a=",
       ",e=mix(.02,.12,smoothstep(.05,.5,mx)),R=min(1.,mx+e); int n=mx<.02?1:int(clamp(ceil(float(MUESTRAS)*R*R),min(10.,float(MUESTRAS)),float(MUESTRAS)));\n  for(int i=1;i<n;i++){float f=sqrt(float(i)/float(n))*R; float a=")
cambia("float k=smoothstep(f-.12,f+.12,cq);", "float k=smoothstep(f-e,f+e,cq); if(dq<d0-.3)k*=smoothstep(0.,.06,cq);")
# Rótulos nítidos: lo que está poco detrás del producto queda a foco; el fondo lejano sigue igual de suave.
cambia("abs(clamp(k>0.?k*.5:k*1.1,-1.,1.))", "abs(clamp(k>0.?max(0.,k*.62-.11):k*1.1,-1.,1.))")
cambia("return clamp(k>0.?k*.5:k*1.1,-1.,1.)", "return clamp(k>0.?max(0.,k*.62-.11):k*1.1,-1.,1.)")
# En reposo la computadora dibuja a resolución completa.
cambia("escala * 1.45", "escala * (movil ? 1.45 : 1.7)")
# El rebote del color del muro teñía de rosa las tapas y el desodorante blanco: ahora es casi neutro.
cambia("c.reb.color.copy(c.color)", "c.reb.color.copy(c.color).lerp(BLANCO, noche ? 0 : 0.72)")
cambia("let ponLuz = () => {}", "let ponLuz = () => {}; const BLANCO = new T.Color(0xffffff)")
cambia("c.reb.intensity = noche ? 4 : 15", "c.reb.intensity = noche ? 4 : 11")
cambia("noche ? 0x2c2236 : 0xffd9c0); cielo.intensity", "noche ? 0x2c2236 : 0xf4e6dc); cielo.intensity")
# Portada de computadora: el disco completo, sin cortarse a la izquierda.
cambia("{ az: 0.1, r: 33, y: 31,", "{ az: 0.1, r: 36.6, y: 34.4,")
# Celular, portada: un poco girada para que se lea «Aromaterapia» en su muro.
cambia("{ az: -0.62, r: 52,", "{ az: -0.36, r: 52,")
# Celular: el panel ya no tapa la base del frasco.
cambia("y: 3.6, mr: 4.4, my: 0.55,", "y: 3.6, mr: 4.4, my: 0.2,")
# ... y el nombre del patio baja lo mismo, para no meterse bajo la barra.
cambia("- 0.3, 4.8)", "- 0.3, 4.42)")

# 3. Frascos: cada uno eran 6 a 9 mallas, dibujadas también una por una en las sombras. Se une lo que comparte material,
#    las medidas se reutilizan entre frascos del mismo envase y la sombra sale en una sola llamada.
for _x, _y in [("import * as T from 'three'\n", "import * as T from 'three'\nimport { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'\n"),
               ("export function frasco(tipo, mat) {", """const moldes = new WeakMap()
function molde(tipo, mat) {
  if (!moldes.has(mat)) moldes.set(mat, new Map())
  const de = moldes.get(mat); if (de.has(tipo)) return de.get(tipo)
  const g = armaFrasco(tipo, mat), juntos = new Map(); g.updateMatrixWorld(true)
  g.traverse(o => { if (!o.isMesh) return; const k = o.material.uuid + o.castShadow; if (!juntos.has(k)) juntos.set(k, { m: o.material, sombra: o.castShadow, geos: [] }); const b = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const n in b.attributes) if (!['position', 'normal', 'uv'].includes(n)) b.deleteAttribute(n); juntos.get(k).geos.push(b) })
  // Primero lo que da sombra, junto por cara: three decide la cara de la sombra según la del material.
  const partes = [...juntos.values()].sort((a, b) => b.sombra - a.sombra || a.m.side - b.m.side), geo = mergeGeometries(partes.flatMap(p => p.geos), false); geo.computeBoundingSphere(); geo.computeBoundingBox()
  let desde = 0, guia = null
  for (const p of partes) {
    p.desde = desde; p.cuantos = p.geos.reduce((s, b) => s + b.index.count, 0); desde += p.cuantos
    if (p.sombra) { if (guia?.m.side !== p.m.side) { guia = p; p.sombra = 0 } else p.sombra = false; guia.sombra += p.cuantos }
    p.geo = new T.BufferGeometry(); p.geo.setIndex(geo.index); for (const n in geo.attributes) p.geo.setAttribute(n, geo.attributes[n])
    p.geo.boundingSphere = geo.boundingSphere; p.geo.boundingBox = geo.boundingBox; p.geo.setDrawRange(p.desde, p.cuantos)
  }
  const r = { partes, datos: g.userData }; de.set(tipo, r); return r
}
export function frasco(tipo, mat) {
  const { partes, datos } = molde(tipo, mat), g = new T.Group(), et = datos.etiqueta.clone()
  for (const p of partes) {
    const o = new T.Mesh(p.geo, p.m === datos.etiqueta ? et : p.m); o.matrixAutoUpdate = false; g.add(o)
    // Una malla da la sombra de todas las de su misma cara.
    if (p.sombra) { o.castShadow = true; o.onBeforeShadow = () => p.geo.setDrawRange(p.desde, p.sombra); o.onAfterShadow = () => p.geo.setDrawRange(p.desde, p.cuantos) }
  }
  g.userData = { ...datos, etiqueta: et }; return g
}
function armaFrasco(tipo, mat) {""")]:
    assert _f.count(_x) == 1, _x
    _f = _f.replace(_x, _y)
# El 3D corre en un worker (patio.worker.js, puente.ts): mandar el dibujo a la tarjeta de video ocupaba 45 % del hilo
# de la página al desplazar, y los toques esperaban. Sin `document`, los lienzos de las texturas son OffscreenCanvas.
_c = "document.createElement('canvas')"
assert e.count(_c) == 4 and _f.count(_c) == 4, (e.count(_c), _f.count(_c))
e = e.replace(_c, 'PL.lienzoNuevo()'); _f = _f.replace(_c, 'lienzoNuevo()')
_x = "import * as T from 'three'\n"; assert _f.count(_x) == 1
_f = _f.replace(_x, _x + "import { lienzoNuevo } from './plantas.js'\n")
_p = (DEST / 'plantas.js').read_text('utf-8')
(DEST / 'plantas.js').write_text(_p.rstrip() + "\n\n// Lienzo para texturas: en la página o en un worker (sin document).\nexport const lienzoNuevo = () => typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas')\n", 'utf-8', newline='\n')
# Dónde queda en pantalla cada producto que se puede tocar. La página lo consulta sin preguntarle al worker.
cambia("""const h = (it.f.userData.alto || 3) * it.f.scale.x; it.f.getWorldPosition(q1); q2.copy(q1); q1.y += h * 0.5; q2.y += h; q1.project(cam); q2.project(cam)
      const d = Math.hypot((q1.x - x) * W / 2, (q1.y - y) * A / 2), r = Math.max(24, Math.abs(q2.y - q1.y) * A / 2 * 1.15); if (d < r""", """const [zx, zy, r] = zona(it), d = Math.hypot((zx - x) * W / 2, (zy - y) * A / 2); if (d < r""")
cambia("  const cerca = (i, x, y) => {", """  // Centro (de -1 a 1) y radio en píxeles de un producto del graderío.
  const zona = it => { const h = (it.f.userData.alto || 3) * it.f.scale.x; it.f.getWorldPosition(q1); q2.copy(q1); q1.y += h * 0.5; q2.y += h; q1.project(cam); q2.project(cam); return [q1.x, q1.y, Math.max(24, Math.abs(q2.y - q1.y) * A / 2 * 1.15)] }
  const cerca = (i, x, y) => {""")
cambia("    // ¿el punto cae sobre el producto?\n", """    resalta(slug) { for (const c of cuartos) c.hover = c.items.find(it => slug && it.p.slug === slug) ?? null },
    // Lo que la página necesita para saber qué se tocó: la cámara y las zonas del cuarto que se ve.
    zonas() {
      const i = Math.round(s) - 1, c = cuartos[i], de = v => Math.round(v * 1000) / 1000, rayo = new T.Matrix4().multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse).elements.map(v => Math.round(v * 1e5) / 1e5)
      if (!c) return { i, rayo, items: [], toca: null }
      const q = new T.Vector3(); c.frasco.getWorldPosition(q); q.y += 1.4; const k = 1 / (cam.position.distanceTo(q) * Math.tan(cam.fov * P / 360)); q.project(cam)
      return { i, rayo, items: c.items.filter(it => it !== c.principal && it.f.visible && it.t <= 0.05).map(it => { const [x, y, r] = zona(it); return [it.p.slug, de(x), de(y), Math.round(r)] }), toca: [de(q.x), de(q.y), de(0.85 * k / cam.aspect), de(1.7 * k)] }
    },
    // ¿el punto cae sobre el producto?\n""")
# Dos cuadros en cola en la tarjeta de video en lugar de uno: esperar a que se vaciara dejaba huecos de un refresco.
cambia("valla = null, cedidos = 0;", "cedidos = 0; const vallas = [];")
cambia("if (valla) { if (gl.getSyncParameter(valla, gl.SYNC_STATUS) !== gl.SIGNALED && t - previo < 400) return; gl.deleteSync(valla); valla = null }",
       "while (vallas.length && gl.getSyncParameter(vallas[0], gl.SYNC_STATUS) === gl.SIGNALED) gl.deleteSync(vallas.shift())\n    if (vallas.length > 1) { if (t - previo < 400) return; vallas.splice(0).forEach(v => gl.deleteSync(v)) }")
cambia("paso(t); valla = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush()", "paso(t); vallas.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush()")
(DEST / 'frascos.js').write_text(_f, 'utf-8', newline='\n')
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
