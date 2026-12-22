// Perfil de CPU al desplazar 4 s con el 3D puesto (celular): dónde se va el tiempo por cuadro y estado de la escena.
// Uso: node scripts/medir/perfil-uso.mjs URL [CPU=1]
import { abrir } from './navegador.mjs'

const [url, cpu = '1'] = process.argv.slice(2)
const { ctx, p, cerrar } = await abrir('movil')
const cdp = await ctx.newCDPSession(p)
await p.addInitScript(() => {
  const G = WebGL2RenderingContext.prototype
  window.__c = {}
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'useProgram', 'bindFramebuffer', 'texImage2D', 'texSubImage2D', 'linkProgram', 'viewport']) {
    const f = G[k]
    G[k] = function (...a) { __c[k] = (__c[k] ?? 0) + 1; return f.apply(this, a) }
  }
})
await p.goto(url, { waitUntil: 'load' })
await p.waitForTimeout(1500)
await p.touchscreen.tap(200, 700)
await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 40000 })
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu })
await p.waitForTimeout(3000)
await cdp.send('Profiler.enable')
await cdp.send('Profiler.start')
const r = await p.evaluate(() => new Promise((ok) => {
  const a = { ...__c }, t0 = performance.now(), y0 = scrollY
  let n = 0
  const f = (t) => { n++; scrollTo({ top: y0 + ((t - t0) / 4000) * innerHeight * 4, behavior: 'instant' }); if (t - t0 < 4000) requestAnimationFrame(f); else ok({ fps: Math.round(n / 4), lienzo: [...document.querySelectorAll('canvas')].map((c) => `${c.width}x${c.height}`), porCuadro: Object.fromEntries(Object.entries(__c).map(([k, v]) => [k, +((v - (a[k] ?? 0)) / n).toFixed(1)])) }) }
  requestAnimationFrame(f)
}))
const { profile } = await cdp.send('Profiler.stop')
await cerrar()
console.log(JSON.stringify(r))
const nodo = new Map(profile.nodes.map((n) => [n.id, n])), propio = {}
profile.samples.forEach((id, i) => { const f = nodo.get(id).callFrame, k = `${f.functionName || '(anónima)'} ${f.url.split('/').pop().slice(0, 12)}:${f.lineNumber + 1}:${f.columnNumber + 1}`; propio[k] = (propio[k] ?? 0) + profile.timeDeltas[i] / 1000 })
for (const [k, v] of Object.entries(propio).sort((a, z) => z[1] - a[1]).slice(0, 12)) console.log(`  ${Math.round(v)} ms ${k}`)
