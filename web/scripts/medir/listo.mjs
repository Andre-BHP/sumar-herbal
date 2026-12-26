// Cuánto tarda en responder un filtro del catálogo y «Agregar» en la ficha en celular medio (CPU 4x, 4G lenta), tocando apenas se ve la página.
//   node scripts/medir/listo.mjs URL_A URL_B [vueltas=5]
import { chromium } from '@playwright/test'
const [A, B, n = '5'] = process.argv.slice(2), b = await chromium.launch({ channel: 'msedge', headless: true })
const med = (l) => [...l].sort((a, z) => a - z)[l.length >> 1]
const mide = async (u, ficha) => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage(), s = await c.newCDPSession(p), mal = []
  p.on('pageerror', (e) => mal.push(String(e))); p.on('console', (m) => m.type() === 'error' && mal.push(m.text()))
  await s.send('Network.enable'); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await s.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 })
  await p.goto(u + (ficha ? 'producto/microdosis-relax/' : 'catalogo/'), { waitUntil: 'commit' })
  const t = await p.evaluate((ficha) => new Promise((k) => {
    const f = () => {
      const x = ficha ? document.querySelector('main button.boton') : document.querySelectorAll('.filtros button')[2]
      if (x && performance.getEntriesByName('first-contentful-paint').length) {
        // React cuelga sus propiedades del botón cuando ya lo puede atender.
        if (Object.keys(x).some((y) => y.startsWith('__reactProps'))) return k(performance.now())
      }
      setTimeout(f, 30)
    }
    f()
  }), ficha)
  if (!ficha) { await p.locator('.filtros button').nth(2).tap(); await p.waitForFunction(() => document.querySelectorAll('.estante > *').length < 20, null, { timeout: 8000 }) }
  await c.close()
  if (mal.length) console.log('ERROR', u, mal[0].slice(0, 200))
  return t
}
await mide(A)
for (const ficha of [false, true]) {
  const r = { A: [], B: [] }
  for (let i = 0; i < +n; i++) for (const q of i % 2 ? ['B', 'A'] : ['A', 'B']) r[q].push(await mide({ A, B }[q], ficha))
  for (const q of ['A', 'B']) console.log(ficha ? 'ficha' : 'catálogo', q, 'responde a los', (med(r[q]) / 1000).toFixed(2), 's', r[q].map((x) => (x / 1000).toFixed(2)).join(' '))
}
await b.close()
