// Revisa páginas en 360 y 1440 px: errores de consola, 404, scroll horizontal, axe (AA) y captura. En la portada, con el 3D puesto.
// Uso: node scripts/medir/revisar.mjs BASE carpeta equipo(movil|escritorio) [claro|oscuro] [ruta...]
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { abrir } from './navegador.mjs'

const [base, carpeta, equipo, tema = 'claro', ...rutas] = process.argv.slice(2)
const movil = equipo === 'movil'
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
fs.mkdirSync(carpeta, { recursive: true })
const { ctx, cerrar } = await abrir(equipo)
for (const r of rutas.length ? rutas : ['']) {
  const p = await ctx.newPage()
  if (movil) await p.setViewportSize({ width: 360, height: 780 })
  await p.addInitScript((t) => localStorage.setItem('sumar-tema', t), tema)
  const malos = []
  p.on('console', (m) => m.type() === 'error' && malos.push(m.text().slice(0, 200)))
  p.on('pageerror', (e) => malos.push(String(e).slice(0, 300)))
  p.on('response', (s) => s.status() >= 400 && malos.push(`${s.status()} ${s.url()}`))
  await p.goto(base + r, { waitUntil: 'load' })
  if (r === '') {
    movil ? await p.touchscreen.tap(180, 60) : await p.mouse.move(500, 500)
    await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 40000 }).catch(() => malos.push('sin 3D'))
    await p.waitForTimeout(3000)
  } else await p.waitForTimeout(800)
  const nombre = `${r.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'portada'}-${movil ? 360 : 1440}${tema === 'oscuro' ? '-oscuro' : ''}`
  await p.screenshot({ path: path.join(carpeta, nombre + '.png') })
  const ancho = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  await p.addScriptTag({ path: axe })
  const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map((x) => `${x.id} (${x.nodes.length})`))
  console.log(`${malos.length || v.length || ancho > 0 ? 'MAL' : 'bien'} ${nombre}: errores ${JSON.stringify(malos)}, axe ${JSON.stringify(v)}, sobra ${ancho}px`)
  await p.close()
}
await cerrar()
