// Qué pasa al entrar a la portada, con caché vacía: servidor, primer pintado, y del primer toque al 3D.
// Uso: node scripts/medir/entrada.mjs URL [movil|escritorio] [red: real|4g] [CPU=1]
import { abrir } from './navegador.mjs'

const [url, equipo = 'escritorio', red = 'real', cpu = '1'] = process.argv.slice(2)
const movil = equipo === 'movil'
const { ctx, p, cerrar } = await abrir(equipo)
const cdp = await ctx.newCDPSession(p)
await cdp.send('Network.enable')
if (red === '4g') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: (9e6 / 8), uploadThroughput: (3e6 / 8) })
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu })
await p.addInitScript(() => {
  window.__e = { largas: [], lcp: 0 }
  new PerformanceObserver((l) => l.getEntries().forEach((e) => __e.largas.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true })
  new PerformanceObserver((l) => l.getEntries().forEach((e) => (__e.lcp = Math.round(e.startTime)))).observe({ type: 'largest-contentful-paint', buffered: true })
  performance.setResourceTimingBufferSize(1000)
})
if (process.env.PRUEBA) await p.addInitScript(process.env.PRUEBA) // para comparar variantes
await p.goto(url, { waitUntil: 'load' })
await p.waitForTimeout(1500)
const a = await p.evaluate(() => {
  const n = performance.getEntriesByType('navigation')[0]
  return { ttfb: Math.round(n.responseStart), html: Math.round(n.responseEnd), fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime), lcp: __e.lcp, load: Math.round(n.loadEventEnd), kb: Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + r.transferSize, n.transferSize) / 1024), t: performance.now() }
})
movil ? await p.touchscreen.tap(200, 700) : await p.mouse.move(500, 500)
await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 110000 })
const d = await p.evaluate((t) => ({
  total: Math.round(performance.now() - t),
  largas: __e.largas.filter((x) => x[0] > t).map((x) => [Math.round(x[0] - t), x[1]]),
  red: performance.getEntriesByType('resource').filter((r) => r.startTime > t).map((r) => [Math.round(r.startTime - t), Math.round(r.responseEnd - t), Math.round(r.transferSize / 1024), r.name.split('/').pop().slice(0, 40)]),
  marcas: performance.getEntriesByType('mark').filter((m) => /^(sumar|patio)/.test(m.name)).map((m) => [m.name, Math.round(m.startTime - t)]),
}), a.t)
await cerrar()
delete a.t
console.log(equipo, red, 'cpu', cpu, JSON.stringify(a))
console.log(`  señal a 3D: ${d.total} ms; bloqueo ${d.largas.reduce((s, x) => s + x[1], 0)} ms en ${JSON.stringify(d.largas)}`)
if (d.marcas.length) console.log('  marcas', JSON.stringify(d.marcas))
const js = d.red.filter((r) => r[2] > 8).sort((x, y) => y[2] - x[2]).slice(0, 8)
console.log(`  pedido tras la señal: ${d.red.length} archivos, ${d.red.reduce((s, r) => s + r[2], 0)} KB; último llega a ${Math.max(0, ...d.red.map((r) => r[1]))} ms`)
for (const r of js) console.log(`     ${r[0]}-${r[1]} ms ${r[2]} KB ${r[3]}`)
