// Llamadas de WebGL que detienen la página al armar el 3D (más de 15 ms), con el programa y quién las hizo.
// Uso: node scripts/medir/gl.mjs URL [movil|escritorio]
import { abrir } from './navegador.mjs'

const [url, equipo = 'movil'] = process.argv.slice(2)
const movil = equipo === 'movil'
const { ctx, p, cerrar } = await abrir(equipo)
await p.addInitScript(() => {
  const G = WebGL2RenderingContext.prototype
  window.__gl = []
  const src = new WeakMap(), sh = new WeakMap(), enlace = new WeakMap()
  const nombre = (s = '') => (s.match(/#define SHADER_NAME (.*)/)?.[1] || s.match(/#define SHADER_TYPE (.*)/)?.[1] || '?') + ' h' + [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7).toString(36)
  const f0 = G.shaderSource; G.shaderSource = function (s, t) { src.set(s, t); return f0.call(this, s, t) }
  const f1 = G.attachShader; G.attachShader = function (g, s) { sh.set(g, [...(sh.get(g) ?? []), nombre(src.get(s))]); return f1.call(this, g, s) }
  const f2 = G.linkProgram; G.linkProgram = function (g) { enlace.set(g, performance.now()); __gl.push([performance.now(), 0, 'link', sh.get(g)?.join(' | '), '']); return f2.call(this, g) }
  for (const k of Object.getOwnPropertyNames(G)) {
    let f; try { f = G[k] } catch { continue }
    if (typeof f !== 'function' || k === 'constructor') continue
    G[k] = function (...a) {
      const t = performance.now(), r = f.apply(this, a), d = performance.now() - t
      if (d > 15) __gl.push([t, d, k, a[0] instanceof WebGLProgram ? sh.get(a[0])?.join(' | ') + ` (enlazado hace ${Math.round(t - enlace.get(a[0]))} ms) par ${a[1]}` : '', new Error().stack.split('\n').slice(2, 9).map((x) => x.trim().replace(/^at /, '').replace(/https?:.*\//, '')).join(' < ')])
      return r
    }
  }
})
await p.goto(url, { waitUntil: 'load' })
await p.waitForTimeout(1500)
const t = await p.evaluate(() => performance.now())
movil ? await p.touchscreen.tap(200, 700) : await p.mouse.move(500, 500)
await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 60000 })
const g = await p.evaluate(() => __gl)
await cerrar()
for (const [a, d, k, s, q] of g) console.log(`${Math.round(a - t)} ms ${k === 'link' ? 'link' : `${k} BLOQUEA ${Math.round(d)} ms`} ${s}${q ? '\n      ' + q : ''}`)
