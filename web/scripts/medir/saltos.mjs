// Saltos de diseño (CLS) al cargar, con el elemento que se movió. En celular con CPU 4x y red 4G lenta.
// Uso: node scripts/medir/saltos.mjs BASE ruta...
import { abrir } from './navegador.mjs'
const [base, ...rutas] = process.argv.slice(2)
const { ctx, cerrar } = await abrir('movil')
for (const r of rutas) {
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p)
  await cdp.send('Network.enable')
  await cdp.send('Network.clearBrowserCache')
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await p.addInitScript(() => { window.__s = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && __s.push([Math.round(e.startTime), +e.value.toFixed(3), e.sources.slice(0, 3).map((s) => `${s.node?.nodeName}.${s.node?.className ?? ''} ${Math.round(s.previousRect.y)}>${Math.round(s.currentRect.y)}`)]))).observe({ type: 'layout-shift', buffered: true }) })
  await p.goto(base + r, { waitUntil: 'load' }); await p.waitForTimeout(2500)
  const s = await p.evaluate(() => __s)
  console.log(r || '/', s.reduce((a, x) => a + x[1], 0).toFixed(3), JSON.stringify(s))
  await p.close()
}
await cerrar()
