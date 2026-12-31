// Dos versiones del sitio, medidas igual: peso, saltos, cuadros al desplazar y respuesta a los toques, con CPU 4x en celular.
// Uso: node scripts/medir/contra.mjs URL_A URL_B [vueltas=3]
import { chromium } from '@playwright/test'

const [A, B, vueltas = '3'] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] })
const med = (l) => [...l].sort((a, z) => a - z)[Math.floor(l.length / 2)]
const RUTAS = { portada: '', linea: 'catalogo/?linea=Microdosis', producto: 'producto/microdosis-relax/' }
async function mide(base, ruta, w) {
  const movil = w < 700
  const c = await b.newContext({ viewport: { width: w, height: movil ? 844 : 900 }, deviceScaleFactor: movil ? 2 : 1, isMobile: movil, hasTouch: movil })
  const p = await c.newPage(), s = await c.newCDPSession(p)
  let bytes = 0, n = 0
  await s.send('Network.enable')
  s.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; n++ })
  if (movil) await s.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await p.addInitScript(() => {
    window.saltos = 0; window.toques = []
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.saltos += e.value })).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((l) => l.getEntries().forEach((e) => e.interactionId && window.toques.push(e.duration))).observe({ type: 'event', buffered: true, durationThreshold: 16 })
  })
  await p.goto(base + ruta, { waitUntil: 'load' })
  await p.waitForTimeout(1500)
  const alCargar = bytes, pedidos = n
  // Una señal de la persona, y a desplazar 5 s.
  movil ? await p.touchscreen.tap(380, 470).catch(() => {}) : await p.mouse.move(700, 500)
  if (p.url().replace(/\/$/, '') !== (base + ruta).replace(/\/$/, '')) await p.goto(base + ruta, { waitUntil: 'load' })
  await p.waitForTimeout(4000)
  const cuadros = await p.evaluate(() => new Promise((ok) => {
    const t0 = performance.now(), y0 = scrollY, tope = document.documentElement.scrollHeight - innerHeight, d = []
    let u = t0
    const f = (t) => { d.push(t - u); u = t; const k = (t - t0) / 5000; scrollTo({ top: y0 + (tope - y0) * k, behavior: 'instant' }); k < 1 ? requestAnimationFrame(f) : ok({ fps: Math.round((d.length * 1000) / (t - t0)), lentos: d.filter((x) => x > 34).length, peor: Math.round(Math.max(...d.slice(2))) }) }
    requestAnimationFrame(f)
  }))
  await p.waitForTimeout(500)
  const alFinal = bytes
  // Toques: agregar a la bolsa y abrirla.
  await p.evaluate(() => { scrollTo({ top: 0, behavior: 'instant' }); window.toques = [] })
  await p.waitForTimeout(600)
  if (ruta) {
    const x = p.locator('main').getByRole('button', { name: /^Agregar/ }).first()
    await x.scrollIntoViewIfNeeded(); movil ? await x.tap() : await x.click()
    await p.waitForTimeout(900)
  }
  const bolsa = p.getByRole('button', { name: /bolsa/i }).and(p.locator('header button')).first()
  await (movil ? bolsa.tap({ timeout: 4000 }) : bolsa.click({ timeout: 4000 })).catch(() => {})
  await p.waitForTimeout(900)
  const r = await p.evaluate(() => ({ saltos: window.saltos, toque: Math.max(0, ...window.toques) }))
  await c.close()
  return { alCargar: alCargar / 1024, pedidos, alFinal: alFinal / 1024, ...cuadros, ...r }
}
for (const w of [390, 1440])
  for (const [n, ruta] of Object.entries(RUTAS)) {
    const l = { A: [], B: [] }
    for (let i = 0; i < +vueltas; i++) for (const q of i % 2 ? ['B', 'A'] : ['A', 'B']) l[q].push(await mide({ A, B }[q], ruta, w))
    for (const q of ['A', 'B']) {
      const m = (k) => med(l[q].map((x) => x[k]))
      console.log(`${w} ${n} ${q}: al cargar ${Math.round(m('alCargar'))} KB en ${m('pedidos')} pedidos; recorrida ${Math.round(m('alFinal'))} KB; ${m('fps')} cuadros/s, ${m('lentos')} lentos, el peor ${m('peor')} ms; toque ${Math.round(m('toque'))} ms; saltos ${m('saltos').toFixed(3)}`)
    }
  }
await b.close()
