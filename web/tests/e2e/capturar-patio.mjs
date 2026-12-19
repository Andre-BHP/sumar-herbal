// Capturas de la tienda con el diseño «El patio» a 360 y 1440 px, en tema claro y oscuro.
// La portada es una escena 3D con scroll, así que se captura la pantalla (no la página completa).
// Uso: node tests/e2e/capturar-patio.mjs http://localhost:3000 ../capturas/patio
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const [base, destino] = process.argv.slice(2)
mkdirSync(destino, { recursive: true })
const TOMAS = [
  ['portada', '/', null],
  ['patio-microdosis', '/#microdosis', null],
  ['patio-aromaterapia', '/#aromaterapia', null],
  ['todos-al-sol', '/#todos', null],
  ['catalogo', '/catalogo', null],
  ['producto', '/producto/aromazen-lavanda-cbd', null],
  ['checkout', '/checkout', null],
]
const navegador = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist'] })
for (const tema of ['claro', 'oscuro']) {
  for (const ancho of [360, 1440]) {
    const ctx = await navegador.newContext({ viewport: { width: ancho, height: ancho === 360 ? 780 : 900 }, locale: 'es-MX' })
    await ctx.addInitScript((t) => {
      localStorage.setItem('sumar-tema', t)
      if (!localStorage.getItem('sumar.carrito.v2'))
        localStorage.setItem('sumar.carrito.v2', JSON.stringify([{ productoId: 3, slug: 'microdosis-relax', nombre: 'Microdosis Relax', foto: '/img/patio/microdosis-relax.webp', precioCentavos: 20000, cantidad: 1, stock: 50 }]))
    }, tema)
    const p = await ctx.newPage()
    for (const [nombre, ruta] of TOMAS) {
      await p.goto(base + ruta, { waitUntil: 'networkidle' })
      await p.mouse.move(20, 300) // el 3D se arma con la primera señal de la persona
      await p.waitForTimeout(ruta.startsWith('/#') || ruta === '/' ? 3500 : 800)
      const desborde = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      await p.screenshot({ path: `${destino}/${nombre}-${tema}-${ancho}.png` })
      console.log(`${nombre} ${tema} ${ancho}px, desborde ${desborde}px, 3D ${await p.evaluate(() => document.documentElement.classList.contains('con3d'))}`)
    }
    await ctx.close()
  }
}
await navegador.close()
