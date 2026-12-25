/**
 * El patio 3D desde la página. Si el navegador puede, la escena vive en un worker (patio.worker.js) y aquí solo se
 * mandan órdenes; si no, corre en la página como antes. Las dos formas se usan igual.
 */
import { pub } from '@/tienda/ruta'
import { recursos } from './recursos.js'

type Opciones = {
  lienzo: HTMLCanvasElement
  slugs: string[]
  movil: boolean
  quieto: boolean
  noche: boolean
  /** Dónde va el recorrido al abrir: 0 es la vista de arriba; 1, 2…, cada patio. */
  lugar: number
  /** Teléfono o tableta y cómo entra ahí el 3D (modo.js). */
  celular: boolean
  prueba: boolean
  forzado: boolean
  nivel: number
  /** Cómo salió la prueba oculta o que la escena se aligeró. */
  aviso: (d: Aviso) => void
  /** El 3D ya abierto dejó de funcionar: contexto perdido, error o worker muerto. Se avisa una sola vez. */
  cae: (motivo: string) => void
}
/** El hilo que abrió adelanta.js antes de que llegara React. */
type Adelanto = { w: Worker; avisos: Aviso[]; mal: boolean; suelta: () => void }
export type Aviso = { prueba?: { p95: number; cps: number }; nivel?: number; cps?: number; cae?: string; error?: string; creado?: boolean; listo?: boolean; sigo?: boolean; zonas?: Zonas }
type Zonas = { i: number; rayo: number[]; items: [string, number, number, number][]; toca: number[] | null }
export type Patio3D = {
  listo: Promise<void>
  destruir(): void
  ir(s: number): void
  cede(): void
  tema(oscuro: boolean): void
  saltar(s: number): void
  puntero(x: number, y: number): void
  ficha(si: boolean): void
  producto(i: number, p: { slug: string }): void
  agarrar(i: number): void
  girar(i: number, d: number): void
  soltar(i: number): void
  activar(si: boolean): void
  fijar(escala: number): void
  elegir(i: number, x: number, y: number, marca?: boolean): string | null
  cuarto(x: number, y: number): number
  /** Empieza o deja de contar los cuadros del 3D (panel ?medir=1); llegan por aviso. Dice si corre en su propio hilo. */
  cuenta(si: boolean): boolean
  toca(i: number, x: number, y: number): boolean
}

/** Dirección completa donde viven las imágenes, las letras y los reflejos (public/). */
const base = () => new URL(pub('/x'), location.href).href.slice(0, -2)

/** Un lienzo ya entregado a un worker (o con contexto) no se puede volver a usar: se cambia por uno nuevo. */
const fresco = (lienzo: HTMLCanvasElement) => {
  if (!lienzo.dataset.usado) return lienzo
  const otro = lienzo.cloneNode() as HTMLCanvasElement
  delete otro.dataset.usado
  lienzo.replaceWith(otro)
  return otro
}

/** Avisa si la persona está desplazando, para que el armado mande menos a la tarjeta de video. Devuelve cómo dejar de avisar. */
const vigila = (avisa: (si: boolean) => void) => {
  let reloj = 0
  const mueve = () => {
    if (!reloj) avisa(true)
    clearTimeout(reloj)
    reloj = window.setTimeout(() => ((reloj = 0), avisa(false)), 200)
  }
  addEventListener('scroll', mueve, { passive: true })
  return () => {
    removeEventListener('scroll', mueve)
    clearTimeout(reloj)
    avisa(false)
  }
}

async function aparte(o: Opciones, previo?: Adelanto): Promise<Patio3D> {
  const lienzo = o.lienzo
  const mide = () => ({ ancho: lienzo.clientWidth, alto: lienzo.clientHeight, dpr: devicePixelRatio || 1 })
  const w = previo?.w ?? new Worker(new URL('./patio.worker.js', import.meta.url))
  const orden = (m: string, ...a: unknown[]) => w.postMessage({ m, a })
  const cambia = () => w.postMessage({ medidas: mide() })
  let abierto = false, callado = -1
  // Cinco revisiones seguidas (10 s) sin noticias del worker, con la página a la vista: se murió o se colgó.
  const pulso = window.setInterval(() => {
    if (callado < 0) return
    callado = document.hidden ? 0 : callado + 1
    if (callado > 5) cae('el worker no responde')
  }, 2000)
  const cae = (motivo: string) => {
    if (!abierto) return falla(new Error(motivo))
    abierto = false
    destruir()
    o.cae(motivo)
  }
  let zonas: Zonas = { i: -1, rayo: [], items: [], toca: null }
  let resaltado: string | null = null
  const CUARTOS = document.querySelectorAll('.paso').length
  const deja = vigila((si) => w.postMessage({ desplaza: si }))
  const destruir = () => {
    abierto = false
    deja()
    clearInterval(pulso)
    removeEventListener('resize', cambia)
    w.terminate()
  }
  let creado!: () => void, falla!: (e: Error) => void, avisa!: () => void
  const nace = new Promise<void>((si, no) => ((creado = si), (falla = no)))
  const listo = new Promise<void>((si) => (avisa = si))
  const recibe = (d: Aviso) => {
    if (callado > 0) callado = 0
    if (d.prueba || d.nivel || d.cps != null) o.aviso(d)
    else if (d.cae) cae(d.cae)
    else if (d.zonas) zonas = d.zonas
    else if (d.creado) creado()
    else if (d.listo) {
      deja()
      callado = 0
      avisa()
    }
    else if (d.error) falla(new Error(d.error))
  }
  previo?.suelta()
  if (previo) w.postMessage({ desplaza: false }) // el reloj que lo iba a avisar se acaba de soltar
  w.onmessage = ({ data: d }) => recibe(d)
  w.onerror = (e) => cae(e.message || 'el worker no cargó')
  try {
    if (previo) previo.avisos.forEach(recibe)
    else {
      lienzo.dataset.usado = '1'
      const fuera = lienzo.transferControlToOffscreen()
      const { lienzo: _l, cae: _c, aviso: _a, slugs, ...opciones } = o
      w.postMessage({ crear: { base: base(), slugs, opciones, lienzo: fuera, medidas: mide() } }, [fuera])
    }
    addEventListener('resize', cambia)
    await nace
    abierto = true
  } catch (e) {
    destruir()
    throw e
  }
  const punto = (x: number, y: number, z: number) => {
    const m = zonas.rayo
    const k = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15])
    return [0, 1, 2].map((f) => (m[f] * x + m[f + 4] * y + m[f + 8] * z + m[f + 12]) * k)
  }
  return {
    listo,
    destruir,
    ir: (v) => orden('ir', v),
    cede: () => {}, // en su propio hilo no hay a quién ceder
    tema: (v) => orden('tema', v),
    saltar: (v) => orden('saltar', v),
    puntero: (x, y) => orden('puntero', x, y),
    ficha: (v) => orden('ficha', v),
    producto: (i, p) => orden('producto', i, p),
    agarrar: (i) => orden('agarrar', i),
    girar: (i, d) => orden('girar', i, d),
    soltar: (i) => orden('soltar', i),
    activar: (v) => orden('activar', v),
    fijar: (v) => orden('fijar', v),
    cuenta: (v) => (w.postMessage({ cuenta: v }), true),
    elegir(i, x, y, marca) {
      let slug: string | null = null, md = Infinity
      if (i === zonas.i)
        for (const [s, zx, zy, r] of zonas.items) {
          const d = Math.hypot(((zx - x) * lienzo.clientWidth) / 2, ((zy - y) * lienzo.clientHeight) / 2)
          if (d < r && d < md) [md, slug] = [d, s]
        }
      if (marca && slug !== resaltado) orden('resalta', (resaltado = slug))
      return slug
    },
    cuarto(x, y) {
      if (!zonas.rayo.length) return -1
      const a = punto(x, y, -1), b = punto(x, y, 1), k = a[1] / (a[1] - b[1])
      const px = a[0] + (b[0] - a[0]) * k, pz = a[2] + (b[2] - a[2]) * k
      if (!(k > 0) || Math.hypot(px, pz) > 13) return -1
      const n = CUARTOS, vuelta = Math.PI * 2
      return Math.floor(((Math.atan2(px, pz) + vuelta) % vuelta) / (vuelta / n)) % n
    },
    toca: (i, x, y) => {
      const t = zonas.toca
      return !!t && i === zonas.i && Math.abs(t[0] - x) < t[2] && Math.abs(t[1] - y) < t[3]
    },
  }
}

export async function abrirPatio(o: Opciones): Promise<Patio3D> {
  const v = window as unknown as { __adelanto?: Adelanto }, previo = v.__adelanto
  // «usado» se queda en el lienzo: si este hilo se cae, el siguiente intento estrena lienzo.
  if (previo) v.__adelanto = undefined
  if (previo && !previo.mal) return aparte(o, previo)
  const lienzo = fresco(o.lienzo)
  // En celular nunca corre en el hilo de la página sin que lo pidan: detendría el desplazamiento.
  const enPagina = !o.celular || o.forzado
  if (typeof Worker !== 'undefined' && 'transferControlToOffscreen' in lienzo)
    try {
      return await aparte({ ...o, lienzo })
    } catch (e) {
      if (!enPagina) throw e
      console.info('3D en la página:', (e as Error).message)
    }
  if (!enPagina) throw new Error('sin WebGL en un hilo aparte')
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('sin WebGL2')
  const trae = recursos(base(), document.fonts)
  const { crearPatio, desplaza, LINEAS, PRODUCTOS, oscuro } = (await import('./todo.js')) as unknown as {
    crearPatio: (o: object) => Promise<Patio3D>
    desplaza: (si: boolean) => void
    LINEAS: { id: string }[]
    PRODUCTOS: { slug: string; linea: string }[]
    oscuro: object
  }
  const productos = PRODUCTOS.filter((p) => o.slugs.includes(p.slug))
  const lineas = LINEAS.filter((l) => productos.some((p) => p.linea === l.id))
  const propio = fresco(lienzo)
  propio.dataset.usado = '1'
  const deja = vigila(desplaza)
  try {
    const patio = await crearPatio({ ...o, prueba: false, lienzo: propio, lineas, productos, oscuro, recursos: trae })
    patio.listo.finally(deja)
    let vive = true, reloj = 0
    const p = patio as unknown as { hechos: () => number }
    patio.cuenta = (si) => {
      clearInterval(reloj)
      let antes = p.hechos()
      if (si) reloj = window.setInterval(() => { const n = p.hechos(); o.aviso({ cps: n - antes }); antes = n }, 1000)
      return false
    }
    const destruir = patio.destruir
    patio.destruir = () => {
      vive = false
      clearInterval(reloj)
      destruir()
    }
    propio.addEventListener('webglcontextlost', () => {
      if (!vive) return
      patio.destruir()
      o.cae('contexto perdido')
    })
    return patio
  } catch (e) {
    deja()
    throw e
  }
}
