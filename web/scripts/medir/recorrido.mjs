// Recorre la demostración como cliente y deja una captura por paso: portada, cinco patios, ficha, catálogo, filtro,
// producto, bolsa, checkout, pago simulado, pedido, rastreo, cuenta, 404 y panel. Revisa consola, 404, scroll horizontal y axe.
// Uso: node scripts/medir/recorrido.mjs BASE/ carpeta ancho claro|oscuro [reducido]
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { abrir } from './navegador.mjs'
const [base, carpeta, ancho = '360', tema = 'claro', reducido] = process.argv.slice(2)
const w = +ancho, movil = w < 700, alto = movil ? 780 : w < 1100 ? 1024 : 900
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js')
fs.mkdirSync(carpeta, { recursive: true })
const { ctx, cerrar } = await abrir(movil ? 'movil' : 'escritorio')
const p = await ctx.newPage()
p.setDefaultTimeout(12000)
await p.setViewportSize({ width: w, height: alto })
if (reducido) await p.emulateMedia({ reducedMotion: 'reduce' })
await p.addInitScript((t) => localStorage.setItem('sumar-tema', t), tema)
let malos = [], n = 0, defectos = 0
p.on('console', (m) => m.type() === 'error' && malos.push(m.text().slice(0, 160)))
p.on('pageerror', (e) => malos.push(String(e).slice(0, 200)))
p.on('response', (s) => s.status() >= 400 && malos.push(`${s.status()} ${s.url()}`))
const foto = async (nombre, entera) => {
  await p.waitForTimeout(500)
  await p.screenshot({ path: path.join(carpeta, `${w}-${tema}-${String(++n).padStart(2, '0')}-${nombre}.jpg`), type: 'jpeg', quality: 82, fullPage: !!entera, scale: 'css' })
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ path: axe })
  const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map((x) => `${x.id} ${x.nodes.slice(0, 2).map((y) => y.target.join(' ')).join(' | ')}`))
  const mal = malos.length || sobra > 0 || v.length
  if (mal) defectos++
  console.log(`${mal ? 'MAL ' : 'bien'} ${nombre}${mal ? `: ${JSON.stringify({ malos, sobra, axe: v })}` : ''}`)
  malos = []
}
const paso = async (nombre, f, entera) => { try { await f(); await foto(nombre, entera) } catch (e) { defectos++; console.log(`FALLA ${nombre}: ${String(e).split('\n').slice(0, 3).join(' ').slice(0, 300)}`) } }

await p.goto(base, { waitUntil: 'load' })
await paso('portada', async () => {
  await p.waitForTimeout(500)
  movil ? await p.touchscreen.tap(w / 2, alto * 0.5) : await p.mouse.move(w / 2, 420)
  // En celular el 3D entra solo si pasa su prueba (src/patio/modo.js); si no, quedan las imágenes y también vale.
  const v = await (await p.waitForFunction(() => (document.documentElement.classList.contains('con3d') ? '3d' : JSON.parse(localStorage.getItem('sumar-3d') || '{}').r === 'no' && 'imágenes'), null, { timeout: 40000 })).jsonValue()
  if (v !== '3d') console.log('     portada en imágenes: la prueba de velocidad no pasó')
  await p.waitForTimeout(3200)
})
const patios = await p.evaluate(() => [...document.querySelectorAll('.paso')].slice(1).map((x) => x.id || x.querySelector('[id]')?.id))
for (let i = 0; i < 5; i++) await paso('patio-' + (i + 1), async () => { await p.evaluate((i) => scrollTo({ top: (i + 1.18) * document.querySelector('.paso').offsetHeight, behavior: 'instant' }), i); await p.waitForTimeout(3600) })
await paso('ficha', async () => { await p.evaluate(() => scrollTo({ top: 1.18 * document.querySelector('.paso').offsetHeight, behavior: 'instant' })); await p.waitForTimeout(2500); await p.locator('.paso.activo [data-ficha]').first().click(); await p.waitForTimeout(1800) })
await paso('todos', async () => { await p.locator('#ficha [data-cierra]').first().click(); await p.evaluate(() => document.querySelector('#todos').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(900) })
await paso('pie', async () => { await p.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await p.waitForTimeout(900) })
await paso('catalogo', async () => { await p.goto(base + 'catalogo/', { waitUntil: 'load' }); await p.waitForTimeout(1200) })
await paso('busqueda', async () => { await p.getByRole('searchbox', { name: 'Buscar producto' }).fill('relx'); await p.waitForTimeout(700) })
await paso('sin-resultados', async () => { await p.getByRole('searchbox', { name: 'Buscar producto' }).fill('zzzzqq'); await p.waitForTimeout(700) })
await paso('filtro', async () => { await p.goto(base + 'catalogo/?linea=Tinturas', { waitUntil: 'load' }); await p.waitForTimeout(1200) })
const slug = JSON.parse(fs.readFileSync('src/demo/catalogo.json', 'utf8')).productos.find((x) => /relax/i.test(x.nombre)).slug
await paso('producto', async () => { await p.goto(`${base}producto/${slug}/`, { waitUntil: 'load' }); await p.waitForTimeout(1200) }, true)
await paso('bolsa', async () => { await p.getByRole('button', { name: /^Agregar/ }).first().click(); await p.waitForTimeout(900); if (!(await p.getByRole('dialog').isVisible().catch(() => false))) await p.getByRole('button', { name: /Abrir bolsa/ }).click(); await p.waitForTimeout(700) })
await paso('checkout-datos', async () => { await p.getByRole('button', { name: 'Continuar al pago' }).click(); await p.waitForURL(/checkout/); await p.getByLabel('Nombre completo').waitFor() }, true)
await paso('checkout-error', async () => { await p.getByRole('button', { name: 'Continuar al envío' }).click() })
await paso('checkout-envio', async () => {
  await p.getByLabel('Nombre completo').fill('Prueba Recorrido'); await p.getByLabel('Correo').fill('prueba@ejemplo.mx'); await p.getByLabel('Teléfono (10 dígitos)').fill('3312345678')
  await p.getByRole('button', { name: 'Continuar al envío' }).click(); await p.getByLabel('Calle y número').waitFor()
}, true)
await paso('checkout-pago', async () => {
  await p.getByLabel('Calle y número').fill('Av. Patria 100'); await p.getByLabel('Colonia').fill('Centro'); await p.getByLabel('Código postal').fill('45100')
  await p.getByRole('button', { name: 'Continuar al pago' }).click(); await p.locator('[data-prueba="pagar-simulado"]').waitFor()
}, true)
let folio = ''
await paso('pedido', async () => { await p.locator('[data-prueba="pagar-simulado"]').click(); await p.getByRole('heading', { level: 1, name: /pago llegó/ }).waitFor(); folio = (await p.locator('body').innerText()).match(/SH-[\w-]+/)?.[0] ?? '' }, true)
await paso('rastreo-vacio', async () => { await p.goto(base + 'rastrear/', { waitUntil: 'load' }); await p.waitForTimeout(900) })
await paso('rastreo', async () => { await p.getByLabel('Folio').fill(folio); await p.getByLabel('Correo').fill('prueba@ejemplo.mx'); await p.getByRole('button', { name: 'Buscar pedido' }).click(); await p.getByRole('heading', { level: 1, name: /pago llegó/ }).waitFor() })
await paso('cuenta', async () => { await p.goto(base + 'cuenta/', { waitUntil: 'load' }); await p.waitForTimeout(1000) })
await paso('nosotros', async () => { await p.goto(base + 'nosotros/', { waitUntil: 'load' }); await p.waitForTimeout(1000) }, true)
await paso('404', async () => { await p.goto(base + 'no-existe/', { waitUntil: 'load' }); malos = malos.filter((x) => !/404/.test(x)); await p.waitForTimeout(900) })
await paso('panel', async () => { await p.goto(base + 'panel/', { waitUntil: 'load' }); await p.waitForTimeout(1200) }, true)
await cerrar()
console.log(`${w} ${tema}: ${n} pasos, ${defectos} con defecto`)
process.exit(0)
