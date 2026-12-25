// Saca las imágenes de respaldo del patio (mientras carga el 3D y para equipos sin WebGL2), de día y de noche,
// desde la tienda corriendo. Uso, desde web/ y con la tienda en :3000: node scripts/quietas.mjs [http://localhost:3000] [verticales]
// Es la versión para la tienda de muestras/_fuente/patio/quietas.mjs.
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:3000', VERTICALES = process.argv[3] === 'verticales'
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
for (const [tema, prefijo] of [
  ['claro', 'quieta-'],
  ['oscuro', 'quieta-noche-'],
]) {
  const ctx = await b.newContext(VERTICALES ? { viewport: { width: 450, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1600, height: 1000 } })
  // En celular el 3D se pide a propósito: si no, primero haría su prueba (src/patio/modo.js).
  await ctx.addInitScript((t) => (localStorage.setItem('sumar-tema', t), localStorage.setItem('sumar-vista', '3d')), tema)
  const p = await ctx.newPage()
  await p.goto(base + '/')
  await p.mouse.move(20, 300) // el 3D se arma con la primera señal de la persona
  await p.waitForFunction(() => window.patio, null, { timeout: 60000 })
  await p.addStyleTag({ content: '.barra,.paso,.azulejos,.pie-pagina,nextjs-portal{visibility:hidden!important}' })
  for (let i = 0; i < 6; i++) {
    await p.evaluate((i) => {
      window.patio.fijar(1)
      window.patio.ir = () => {}
      window.patio.saltar(i)
    }, i)
    await p.waitForTimeout(1800)
    const png = await p.screenshot()
    if (VERTICALES) {
      await sharp(png).webp({ quality: 74, effort: 6 }).toFile(`public/img/patio/${prefijo}${i}-v.webp`)
      continue
    }
    await sharp(png).webp({ quality: 74, effort: 6 }).toFile(`public/img/patio/${prefijo}${i}.webp`)
    await sharp(png).resize(800, 500).webp({ quality: 72, effort: 6 }).toFile(`public/img/patio/${prefijo}${i}-800.webp`)
    console.log(`${prefijo}${i}.webp`)
  }
  await ctx.close()
}
await b.close()
