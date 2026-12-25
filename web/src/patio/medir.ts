/**
 * Panel de medición para un teléfono de verdad: se abre con ?medir=1 en la portada (Patio.tsx lo pide solo entonces).
 * Barra chica con lo que pasa en vivo; «Probar» recorre la portada solo, 15 s con imágenes y 15 s con el 3D, y al final deja todo
 * en una hoja para una sola captura. No manda nada a ningún lado y no guarda nada.
 */
type Puertas = {
  pasos: () => number
  alto: () => number
  cambia: (v: '3d' | 'ligero', prueba: boolean) => void
  activo: () => 'tres' | 'imagenes'
  /** Cuenta los cuadros del 3D; dice si corre en su propio hilo, o null si no hay 3D. */
  cuenta: (si: boolean) => boolean | null
}
type Toma = { cps: number; peor: number; largas: number; tres: number | null; nota: string }

const CSS = `
.medir{position:fixed;z-index:60;inset:auto .5rem .5rem;color:#fff;background:#10201f;border-radius:1.2rem;font:600 1.125rem/1.3 system-ui,sans-serif;box-shadow:0 .4rem 1.4rem rgba(0,0,0,.4)}
.medir .vivo{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;padding:.7rem .8rem}.medir .vivo p{flex:1 1 8rem;margin:0}
.medir button{min-height:48px;padding:0 1.1rem;border-radius:99rem;background:#ffc933;color:#2b1a00;font:inherit}.medir button.dos{background:#2f4a48;color:#fff}
.medir[data-hoja]{inset:0;border-radius:0;overflow:auto;padding:.6rem .9rem;font-size:1.0625rem;line-height:1.2}.medir .hoja{display:none}.medir[data-hoja] .hoja{display:block}.medir[data-hoja] .vivo{padding:.6rem 0 0}.medir[data-hoja] .vivo p{display:none}
.medir h2{font:700 1.25rem/1.2 system-ui,sans-serif;letter-spacing:0;margin:0 0 .4rem}
.medir table{width:100%;border-collapse:collapse}.medir th{font-weight:500;text-align:left;color:#bfd3d0;padding:.22rem .6rem .22rem 0;vertical-align:top;white-space:nowrap}.medir td{padding:.22rem 0;font-weight:700;overflow-wrap:anywhere}
.medir tr+tr>*{border-top:1px solid #2f4a48}.medir table+table{margin-top:.4rem;font-size:1.1875rem}.medir table+table tr:first-child>*{color:#ffc933}`

const espera = (ms: number) => new Promise<void>((k) => setTimeout(k, ms))
const seg = (ms: number) => (ms > 0 ? (ms / 1000).toFixed(1) + ' s' : 'no apareció')

async function equipo() {
  const ua = navigator.userAgent
  type Datos = { model?: string; platformVersion?: string; fullVersionList?: { brand: string; version: string }[] }
  const d = (navigator as unknown as { userAgentData?: { platform: string; getHighEntropyValues(l: string[]): Promise<Datos> } }).userAgentData
  const x: Datos = (await d?.getHighEntropyValues(['model', 'platformVersion', 'fullVersionList']).catch(() => undefined)) ?? {}
  const marca = x.fullVersionList?.find((b) => !/Not|Chromium/.test(b.brand)) ?? x.fullVersionList?.find((b) => b.brand === 'Chromium')
  const m = ua.match(/(SamsungBrowser|EdgA?|OPR|Firefox|FxiOS|CriOS|Chrome|Version)\/([\d.]+)/)
  const nombre = m ? (m[1] === 'Version' ? 'Safari' : m[1]) + ' ' + m[2] : ua.slice(0, 60)
  const so = d ? `${d.platform} ${x.platformVersion ?? ''}` : (ua.match(/(Android [\d.]+|iPhone OS [\d_]+|CPU OS [\d_]+|Windows NT [\d.]+|Mac OS X [\d_.]+)/)?.[1] ?? '').replaceAll('_', '.')
  return { navegador: marca ? `${marca.brand.replace('Microsoft ', '')} ${marca.version}` : nombre, sistema: [so.trim(), x.model].filter(Boolean).join(', ') || 'no lo dice' }
}
function grafica() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return 'sin WebGL2'
    const e = gl.getExtension('WEBGL_debug_renderer_info')
    const n = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return n.match(/^ANGLE \([^,]+, (.+?)(?: \(0x\w+\))?(?: Direct3D.*|, .*)?\)$/)?.[1] ?? n
  } catch {
    return 'no la da'
  }
}
/** Cuándo se vio la portada: el elemento más grande de la primera pantalla o, si el navegador no lo mide, el primer pintado. */
const portada = () =>
  new Promise<number>((listo) => {
    const pintado = () => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now()
    let ultimo = 0
    try {
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (ultimo = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true })
    } catch {}
    setTimeout(() => listo(ultimo || pintado()), 400)
  })

export function panel(p: Puertas): () => void {
  const caja = document.createElement('aside')
  caja.className = 'medir'
  caja.setAttribute('aria-label', 'Medición de este teléfono')
  caja.innerHTML = `<style>${CSS}</style><div class="hoja"><h2>Sumar Herbal en este teléfono</h2><table data-datos></table><table data-tomas></table></div><div class="vivo"><p role="status"></p><button type="button" data-probar>Probar</button><button type="button" class="dos" data-ver>Ver datos</button></div>`
  document.body.append(caja)
  const q = <E extends HTMLElement>(s: string) => caja.querySelector<E>(s)!
  const vivo = q('.vivo p'), bp = q<HTMLButtonElement>('[data-probar]'), bv = q<HTMLButtonElement>('[data-ver]')
  let abierto = true, probando = false, nivel = 0, cps3d: number | null = null, aparte: boolean | null = null, abrio = 0
  const datos = { navegador: '', sistema: '', grafica: '', portada: 0 }
  void equipo().then((e) => Object.assign(datos, e))
  void portada().then((t) => (datos.portada = t))
  setTimeout(() => (datos.grafica = grafica()), 300)

  // Cuadros de la página, por separado quieta y desplazando. Lo que tarda más de 1 s sin la página a la vista no cuenta.
  let previo = 0, movio = -1e9, toma: { t: number[]; tres: number[] } | null = null
  const cuentas = { reposo: [0, 0], mueve: [0, 0], peor: 0 }
  const alMover = () => (movio = performance.now())
  addEventListener('scroll', alMover, { passive: true })
  const alAvisar = (e: Event) => {
    const d = (e as CustomEvent<{ cps?: number; nivel?: number }>).detail
    if (d.nivel) nivel = d.nivel
    if (d.cps != null) {
      cps3d = d.cps
      toma?.tres.push(d.cps)
    }
  }
  addEventListener('sumar:aviso', alAvisar)
  const cuadro = (t: number) => {
    if (!abierto) return
    requestAnimationFrame(cuadro)
    const ms = previo ? t - previo : 0
    previo = t
    if (!ms || document.hidden || 'hoja' in caja.dataset) return
    const c = t - movio < 150 ? cuentas.mueve : cuentas.reposo
    c[0]++
    c[1] += ms
    if (t - movio < 150) cuentas.peor = Math.max(cuentas.peor, ms)
    toma?.t.push(ms)
  }
  requestAnimationFrame(cuadro)
  const cps = ([n, ms]: number[]) => (ms > 300 ? Math.round((n * 1000) / ms) + ' por segundo' : 'falta desplazar')
  const modo = () => (p.activo() === 'tres' ? (nivel ? '3D reducido' : '3D') : 'Imágenes')
  const reloj = setInterval(() => {
    const hay = p.activo() === 'tres'
    if (hay && aparte === null) aparte = p.cuenta(true)
    if (!hay) aparte = cps3d = null
    if (hay && !abrio) abrio = performance.getEntriesByName('sumar:3d')[0]?.startTime ?? performance.now()
    if (!probando) vivo.textContent = `${modo()}${cps3d === null ? '' : `, ${cps3d} por segundo`}. Desplaza la página o toca Probar.`
  }, 500)

  const tomas: Record<string, Toma> = {}
  const pinta = () => {
    const n = navigator as unknown as { deviceMemory?: number }
    let r: { p?: number } | null = null
    try {
      r = JSON.parse(localStorage.getItem('sumar-3d') || 'null')
    } catch {}
    const filas: [string, string][] = [
      ['Navegador', datos.navegador],
      ['Sistema', datos.sistema],
      ['Gráfica', datos.grafica],
      ['Pantalla', `${innerWidth} x ${innerHeight}, ${Math.round(devicePixelRatio * 100) / 100} por píxel`],
      ['Equipo', `${navigator.hardwareConcurrency || '?'} núcleos${n.deviceMemory ? `, ${n.deviceMemory} GB o más` : ''}`],
      ['Modo', modo() + (aparte === null ? '' : aparte ? ', en su propio hilo' : ', en el hilo de la página')],
      ['Prueba oculta', r?.p ? `${r.p} ms (pasa con 20)` : 'sin hacer'],
      ['Portada visible', seg(datos.portada)],
      ['3D visible', seg(abrio)],
      ['Cuadros, quieta', cps(cuentas.reposo)],
      ['Al desplazar', cps(cuentas.mueve)],
      ['Peor pausa', cuentas.peor ? Math.round(cuentas.peor) + ' ms' : 'falta desplazar'],
    ]
    const tabla = (l: string[][]) => l.map((f) => { const tr = document.createElement('tr'); f.forEach((x, i) => { const c = document.createElement(i ? 'td' : 'th'); c.textContent = x; tr.append(c) }); return tr })
    q('[data-datos]').replaceChildren(...tabla(filas))
    const { imagenes: a, tres: b } = tomas
    const ve = (t: Toma | undefined, f: (t: Toma) => string) => (!t ? '' : t.nota && !t.cps ? t.nota : f(t))
    q('[data-tomas]').replaceChildren(
      ...(a || b ? tabla([['Probar', 'Imágenes', b && b.cps ? b.nota : '3D'], ['Cuadros por segundo', ve(a, (t) => String(t.cps)), ve(b, (t) => String(t.cps))], ['Peor pausa', ve(a, (t) => t.peor + ' ms'), b?.cps ? b.peor + ' ms' : ''], ['Pausas largas', ve(a, (t) => String(t.largas)), b?.cps ? String(b.largas) : ''], ['Cuadros del 3D', 'no aplica', b?.tres != null ? String(b.tres) : '']]) : []),
    )
  }
  const hoja = (si: boolean) => {
    if (si) {
      pinta()
      caja.dataset.hoja = ''
    } else delete caja.dataset.hoja
    bv.textContent = si ? 'Cerrar' : 'Ver datos'
  }
  bv.onclick = () => hoja(!('hoja' in caja.dataset))

  const recorre = async (nombre: string): Promise<Toma | null> => {
    scrollTo({ top: 0, behavior: 'instant' })
    await espera(1200)
    toma = { t: [], tres: [] }
    const dura = 15000, t0 = performance.now(), fondo = p.pasos() * p.alto()
    await new Promise<void>((k) => {
      const f = () => {
        const a = (performance.now() - t0) / dura
        if (a >= 1 || !abierto || !probando) return k()
        scrollTo({ top: fondo * (1 - Math.abs(1 - 2 * a)), behavior: 'instant' })
        vivo.textContent = `${nombre}: faltan ${Math.ceil(15 * (1 - a))} s. No toques la pantalla.`
        requestAnimationFrame(f)
      }
      requestAnimationFrame(f)
    })
    const { t, tres } = toma
    toma = null
    if (!t.length || !abierto) return null
    return { cps: Math.round((t.length * 1000) / t.reduce((a, b) => a + b, 0)), peor: Math.round(Math.max(...t)), largas: t.filter((x) => x > 200).length, tres: tres.length ? Math.round(tres.reduce((a, b) => a + b, 0) / tres.length) : null, nota: '' }
  }
  bp.onclick = async () => {
    if (probando) return void (probando = false)
    probando = true
    hoja(false)
    bp.textContent = 'Parar'
    bv.hidden = true
    const antes = p.activo()
    p.cambia('ligero', true)
    const a = await recorre('Con imágenes')
    if (a) tomas.imagenes = a
    if (probando && abierto) {
      scrollTo({ top: 0, behavior: 'instant' })
      nivel = 0
      p.cambia('3d', true)
      for (let k = 0; k < 160 && probando && abierto && p.activo() !== 'tres'; k++) {
        vivo.textContent = `Abriendo el 3D: ${Math.round(k / 4)} s`
        await espera(250)
      }
      if (p.activo() === 'tres') {
        aparte = p.cuenta(true)
        const b = await recorre('Con 3D')
        if (b) tomas.tres = { ...b, nota: modo(), ...(p.activo() === 'tres' ? {} : { nota: 'El 3D se cerró' }) }
      } else if (probando) tomas.tres = { cps: 0, peor: 0, largas: 0, tres: null, nota: 'no abrió en 40 s' }
    }
    if (!abierto) return
    if (tomas.tres && tomas.imagenes) hoja(true)
    if (antes === 'imagenes') p.cambia('ligero', true)
    scrollTo({ top: 0, behavior: 'instant' })
    probando = false
    bp.textContent = 'Probar'
    bv.hidden = false
  }
  return () => {
    abierto = probando = false
    clearInterval(reloj)
    removeEventListener('scroll', alMover)
    removeEventListener('sumar:aviso', alAvisar)
    caja.remove()
  }
}
