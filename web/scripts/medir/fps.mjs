// Cuadros por segundo del 3D mientras se desplaza la portada (5 s) y en reposo (3 s).
// Uso: node scripts/medir/fps.mjs URL movil|escritorio [CPU=1]
import { abrir } from './navegador.mjs'

const [url, equipo = 'movil', cpu = '1'] = process.argv.slice(2)
const { ctx, p, cerrar } = await abrir(equipo)
await p.goto(url, { waitUntil: 'load' })
await p.waitForTimeout(1500)
equipo === 'movil' ? await p.touchscreen.tap(200, 700) : await p.mouse.move(500, 500)
await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 40000 })
await (await ctx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +cpu })
await p.waitForTimeout(4000)
const cuenta = (ms, mover) =>
  p.evaluate(
    ([ms, mover]) =>
      new Promise((ok) => {
        const t0 = performance.now(), y0 = scrollY
        let n = 0
        const f = (t) => {
          n++
          if (mover) scrollTo({ top: y0 + ((t - t0) / ms) * innerHeight * 5, behavior: 'instant' })
          t - t0 < ms ? requestAnimationFrame(f) : ok(Math.round((n * 1000) / (t - t0)))
        }
        requestAnimationFrame(f)
      }),
    [ms, mover],
  )
const reposo = await cuenta(3000, false)
console.log(`${equipo} cpu ${cpu}: ${await cuenta(5000, true)} al desplazar, ${reposo} en reposo`)
await cerrar()
