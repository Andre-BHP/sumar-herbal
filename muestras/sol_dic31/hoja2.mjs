// Toma la tienda local de verdad y arma capturas/mano_sol_2.png. Uso: node hoja2.mjs http://localhost:3105 (con PAGOS_SIMULADOS=1)
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'; import fs from 'node:fs'
const { chromium } = createRequire(path.resolve('../../web/package.json'))('@playwright/test')
const B = process.argv[2], F = 'fondo/h2-'; fs.mkdirSync('fondo', { recursive: true })
const b = await chromium.launch({ channel: 'msedge' })
async function serie(k, w, h, tema) {
  const movil = w < 700, c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: movil ? 2 : 1, isMobile: movil, hasTouch: movil }), p = await c.newPage()
  await p.addInitScript((t) => localStorage.setItem('sumar-tema', t), tema)
  const foto = async (n) => { await p.waitForTimeout(1100); await p.screenshot({ path: `${F}${k}-${n}.png` }) }
  const ve = async (u, n) => { await p.goto(B + u); await foto(n) }
  await ve('/', 'portada'); await ve('/catalogo?linea=Microdosis', 'linea'); await ve('/producto/aromazen-lavanda-cbd', 'producto')
  if (movil) { await p.locator('#t-rel').evaluate((e) => scrollTo({ top: e.getBoundingClientRect().top + scrollY - 480, behavior: 'instant' })); await foto('hermanos') }
  await p.goto(B + '/catalogo'); await p.waitForTimeout(800)
  for (const n of ['Microdosis Relax', 'Cannabidiol Full Spectrum 100mg', 'Aromazen Lavanda & CBD']) await p.getByRole('button', { name: 'Agregar ' + n, exact: true }).click()
  await p.waitForTimeout(900); await p.getByRole('button', { name: /Abrir bolsa/ }).click(); await foto('bolsa')
  await p.getByRole('button', { name: 'Continuar al pago' }).click()
  await p.getByLabel('Nombre completo').fill('Prueba Recorrido'); await p.getByLabel('Correo').fill('prueba@ejemplo.mx'); await p.getByLabel('Teléfono (10 dígitos)').fill('3312345678'); await foto('datos')
  await p.getByRole('button', { name: 'Continuar al envío' }).click(); await p.getByLabel('Calle y número').fill('Av. Patria 100'); await p.getByLabel('Colonia').fill('Centro'); await p.getByLabel('Código postal').fill('45100'); await foto('envio')
  await p.getByRole('button', { name: 'Continuar al pago' }).click(); await p.locator('[data-prueba="pagar-simulado"]').waitFor(); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await foto('pago')
  await p.locator('[data-prueba="pagar-simulado"]').click(); await p.getByRole('heading', { level: 1, name: /pago llegó/ }).waitFor(); await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await foto('gracias')
  await c.close()
}
await serie('e', 1440, 900, 'claro'); await serie('eo', 1440, 900, 'oscuro'); await serie('m', 390, 844, 'claro'); await serie('mo', 390, 844, 'oscuro')
const p = await b.newPage({ viewport: { width: 1560, height: 900 } })
await p.goto(pathToFileURL(path.resolve('hoja2.html')).href); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500)
await p.screenshot({ path: '../../capturas/mano_sol_2.png', fullPage: true }); await b.close()
