// Qué ocupa los cuadros largos al usar la portada: graba una traza y reparte cada cuadro en estilo, acomodo, pintado, entrega
// al compositor y guiones; también lo que hacía a la vez el proceso de video. Uso: node scripts/medir/largos.mjs URL [CPU=4] [patio=5] [traza.json]
// Con un archivo .json en lugar de la URL analiza esa traza sin abrir el navegador.
import { readFileSync, writeFileSync } from 'node:fs'


const [url, cpu = '4', patio = '5', guarda] = process.argv.slice(2)
const ev = []
if (url.endsWith('.json')) for (const e of JSON.parse(readFileSync(url, 'utf8'))) ev.push(e)
else {
const { abrir } = await import('./navegador.mjs')
const { b, ctx, p, cerrar } = await abrir('movil')
const cdp = await ctx.newCDPSession(p), nav = await (b ?? ctx.browser()).newBrowserCDPSession()
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu })
await p.goto(url, { waitUntil: 'load' })
await p.waitForTimeout(3000)
await p.touchscreen.tap(200, 700)
await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 90000 })
await p.waitForTimeout(4000)
nav.on('Tracing.dataCollected', (d) => { for (const e of d.value) if (e.dur > 200 || e.ph === 'M') ev.push(e) })
await nav.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'toplevel', 'cc', 'gpu', 'blink', 'disabled-by-default-devtools.timeline', '__metadata'] } })
for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(400) }
const [x, y] = (await cdp.send('Runtime.evaluate', { returnByValue: true, expression: `(() => { const r = document.querySelectorAll('.ruta a')[${+patio - 1}].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()` })).result.value
await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
await p.waitForTimeout(2500)
const fin = new Promise((r) => nav.once('Tracing.tracingComplete', r))
await nav.send('Tracing.end'); await fin; await cerrar()
if (guarda) writeFileSync(guarda, JSON.stringify(ev))
}

const hilos = {}
for (const e of ev) if (e.name === 'thread_name') hilos[`${e.pid}:${e.tid}`] = e.args.name
const de = (e) => hilos[`${e.pid}:${e.tid}`] ?? '?'
// La página: el hilo principal con más pintado.
const cuenta = {}
for (const e of ev) if (e.name === 'Paint' && de(e) === 'CrRendererMain') cuenta[e.pid] = (cuenta[e.pid] ?? 0) + 1
const pid = +Object.entries(cuenta).sort((a, c) => c[1] - a[1])[0][0]
const t0 = ev.reduce((m, e) => (e.pid === pid && e.ts && e.ts < m ? e.ts : m), Infinity)
const mio = ev.filter((e) => e.pid === pid && de(e) === 'CrRendererMain' && e.ph === 'X' && e.dur)
const largas = mio.filter((e) => /RunTask|ThreadControllerImpl::RunTask/.test(e.name) && e.dur > 5e4).sort((a, c) => c.dur - a.dur).slice(0, 5)
const suma = (l, ini, fin) => {
  const m = {}
  for (const e of l) if (e.ts >= ini && e.ts + e.dur <= fin + 1) m[e.name] = (m[e.name] ?? 0) + e.dur / 1000
  return Object.entries(m).sort((a, c) => c[1] - a[1]).filter((x) => x[1] > 6).slice(0, 14).map(([n, d]) => `${n} ${Math.round(d)}`).join(' | ')
}
for (const g of largas) {
  console.log(`${Math.round(g.dur / 1000)} ms (CPU ${Math.round((g.tdur ?? 0) / 1000)}) a los ${Math.round((g.ts - t0) / 1000)}`)
  console.log('   página:', suma(mio.filter((e) => e !== g), g.ts, g.ts + g.dur))
  const gpu = ev.filter((e) => e.ph === 'X' && e.dur > 3e3 && /CrGpuMain|VizCompositor/.test(de(e)) && e.ts < g.ts + g.dur && e.ts + e.dur > g.ts)
  const m = {}
  for (const e of gpu) m[`${de(e)} ${e.name}`] = (m[`${de(e)} ${e.name}`] ?? 0) + e.dur / 1000
  console.log('   video:', Object.entries(m).sort((a, c) => c[1] - a[1]).slice(0, 6).map(([n, d]) => `${n} ${Math.round(d)}`).join(' | '))
}
const todo = {}
for (const n of ['UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'FunctionCall', 'RasterTask']) todo[n] = Math.round(ev.filter((e) => e.pid === pid && e.name === n && e.dur).reduce((s, e) => s + e.dur, 0) / 1000)
console.log('total ms:', JSON.stringify(todo))
