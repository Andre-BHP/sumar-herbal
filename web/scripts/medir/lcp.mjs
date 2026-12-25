// LCP de verdad (no simulado) en celular medio: CPU 4x y 4G lenta, dos versiones alternadas ABBA para que el orden no pese.
// Uso: node scripts/medir/lcp.mjs URL_A URL_B [vueltas=8] [rutas separadas por coma]
import { chromium } from '@playwright/test'

const [A, B, vueltas = '8', rutas = ',catalogo/,producto/microdosis-relax/'] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--ignore-gpu-blocklist'] })
const mide = async (u) => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage(), s = await c.newCDPSession(p)
  await s.send('Network.enable')
  await s.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await s.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 })
  await p.goto(u, { waitUntil: 'load' })
  await p.waitForTimeout(800)
  const v = await p.evaluate(() => new Promise((k) => { let u = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => (u = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => k(u), 200) }))
  await c.close()
  return v
}
const med = (l) => [...l].sort((a, z) => a - z)[Math.floor(l.length / 2)]
await mide(A); await mide(B) // El navegador recién abierto tarda más: estas dos no cuentan.
for (const r of rutas.split(',')) {
  const l = { A: [], B: [] }
  for (let i = 0; i < +vueltas; i++) for (const q of i % 2 ? ['B', 'A'] : ['A', 'B']) l[q].push(await mide({ A, B }[q] + r))
  for (const q of ['A', 'B']) console.log(`${r || 'portada'} ${q} ${(med(l[q]) / 1000).toFixed(2)} s (${l[q].map((x) => (x / 1000).toFixed(2)).join(' ')})`)
}
await b.close()
