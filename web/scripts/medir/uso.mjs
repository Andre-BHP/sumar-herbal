// Fluidez al usar la portada en un celular emulado: tareas largas con su origen, INP aproximado y cuadros por segundo.
// Uso: node scripts/medir/uso.mjs URL [CPU=4] [corridas=3] [patio que se toca=3]
import { abrir } from './navegador.mjs'

const [url, cpu = '4', corridas = '3', patio = '3'] = process.argv.slice(2)
const corto = (u) => (u || '').split('/').pop().split('?')[0]

for (let n = 0; n < +corridas; n++) {
  const { ctx, p, cerrar } = await abrir('movil')
  const cdp = await ctx.newCDPSession(p)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu })
  await p.addInitScript(() => {
    window.__m = { largas: [], cuadros: [], eventos: [] }
    const ver = (type, f, extra) => new PerformanceObserver((l) => l.getEntries().forEach(f)).observe({ type, buffered: true, ...extra })
    ver('longtask', (e) => __m.largas.push([e.startTime, e.duration]))
    ver('long-animation-frame', (e) =>
      __m.cuadros.push({ t: e.startTime, d: e.duration, estilo: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0, s: e.scripts.map((x) => [x.duration, x.forcedStyleAndLayoutDuration, x.invoker, x.sourceFunctionName, x.sourceURL]) }),
    )
    ver('event', (e) => e.interactionId && __m.eventos.push([e.name, e.duration, e.startTime]), { durationThreshold: 16 })
  })
  await p.goto(url, { waitUntil: 'load' })
  await p.waitForTimeout(3000)
  await p.touchscreen.tap(200, 700)
  await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 90000 })
  // HASTA=ms: empieza a esa edad de la página, para comparar versiones que abren el 3D en momentos distintos.
  if (process.env.HASTA) await p.waitForFunction((ms) => performance.now() > ms, +process.env.HASTA, { timeout: 90000 })
  else await p.waitForTimeout(4000)
  // Por CDP y no con p.evaluate ni locator: Playwright inyecta su código en la página (140 ms o más con CPU 4x) y
  // esa tarea larga se contaba como si fuera de la tienda.
  const corre = async (expression) => (await cdp.send('Runtime.evaluate', { expression, returnByValue: true })).result.value
  const t0 = await corre('performance.now()')
  for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(400) }
  const t1 = await corre('performance.now()')
  // Por patio y no por coordenada: si la barra cambia de medidas, el toque cae en otro lado y la comparación no vale.
  const [x, y] = await corre(`(() => { const r = document.querySelectorAll('.ruta a')[${+patio - 1}].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await p.waitForTimeout(2500)
  const m = JSON.parse(await corre('JSON.stringify(__m)'))
  await cerrar()
  const largas = m.largas.filter((x) => x[0] > t0)
  const inp = Math.max(0, ...m.eventos.filter((e) => e[2] > t0).map((e) => e[1]))
  const mayor = (es) => Math.round(Math.max(0, ...es.map((x) => x[1])))
  console.log(`\n#${n + 1} cpu ${cpu}: ${largas.length} largas, mayor ${mayor(largas)} ms (al desplazar ${mayor(largas.filter((x) => x[0] < t1))}, al saltar ${mayor(largas.filter((x) => x[0] >= t1))}), INP ${inp} ms`)
  for (const c of m.cuadros.filter((c) => c.t > t0).sort((a, z) => z.d - a.d).slice(0, 4)) {
    console.log(`  ${c.t > t1 ? 'toque' : 'scroll'} +${Math.round(c.t - (c.t > t1 ? t1 : t0))} ms, cuadro de ${Math.round(c.d)} ms (estilo y pintura ${Math.round(c.estilo)})`)
    for (const s of c.s.sort((a, z) => z[0] - a[0]).slice(0, 3)) console.log(`     ${Math.round(s[0])} ms (forzado ${Math.round(s[1])}) ${s[2]} ${s[3]} ${corto(s[4])}`)
  }
}
