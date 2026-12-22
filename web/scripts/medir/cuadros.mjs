// Fluidez de la portada: cuadros de la página y cuadros del 3D por separado, al desplazar 5 s y en reposo 3 s.
// Con CPU > 1 frena también el worker del 3D (Chrome solo frena el hilo de la página): cada cuadro suyo cuesta CPU veces más.
// Uso: node scripts/medir/cuadros.mjs URL celular|movil|escritorio [CPU=1]
import { abrir } from './navegador.mjs'

const [url, equipo = 'celular', cpu = '1'] = process.argv.slice(2)
const { ctx, p, cerrar } = await abrir(equipo)
await p.goto(url, { waitUntil: 'load' })
await p.waitForTimeout(1500)
equipo === 'escritorio' ? await p.mouse.move(500, 500) : await p.touchscreen.tap(195, 600)
await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 60000 })
// Cada cuadro del 3D cierra con un fenceSync, en la página o en el worker.
const cuenta3d = (freno) => {
  const G = WebGL2RenderingContext.prototype, f = G.fenceSync, raf = globalThis.requestAnimationFrame
  globalThis.__n = 0
  G.fenceSync = function (...a) { globalThis.__n++; return f.apply(this, a) }
  if (freno > 1) globalThis.requestAnimationFrame = (g) => raf.call(globalThis, (t) => { const a = performance.now(); g(t); const fin = performance.now() + (performance.now() - a) * (freno - 1); while (performance.now() < fin); })
}
let donde = p
for (const w of p.workers()) if (await w.evaluate(() => typeof WebGL2RenderingContext !== 'undefined' && !!self.devicePixelRatio).catch(() => false)) donde = w
await donde.evaluate(cuenta3d, donde === p ? 1 : +cpu)
await (await ctx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +cpu })
await p.waitForTimeout(4000)
const mide = async (ms, mover) => {
  const a = await donde.evaluate(() => [__n, performance.now()])
  const pagina = await p.evaluate(([ms, mover]) => new Promise((ok) => {
    const t0 = performance.now(), y0 = scrollY
    let n = 0
    const f = (t) => { n++; if (mover) scrollTo({ top: y0 + (Math.max(0, t - t0) / ms) * innerHeight * 5, behavior: 'instant' }); t - t0 < ms ? requestAnimationFrame(f) : ok(Math.round((n * 1000) / (t - t0))) }
    requestAnimationFrame(f)
  }), [ms, mover])
  const b = await donde.evaluate(() => [__n, performance.now()])
  return `página ${pagina}, 3D ${Math.round(((b[0] - a[0]) * 1000) / (b[1] - a[1]))}`
}
const reposo = await mide(3000, false)
console.log(`${equipo} cpu ${cpu} (${donde === p ? '3D en la página' : '3D en worker'}): al desplazar ${await mide(5000, true)}; en reposo ${reposo}`)
await cerrar()
