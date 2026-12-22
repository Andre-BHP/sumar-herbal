// Cambio de tema con la gota: que termine, que el worker entregue la mancha y cuánto traba la página.
// Uso: node scripts/medir/tema.mjs URL
import { abrir } from './navegador.mjs'
const { p, cerrar } = await abrir('escritorio')
const malos = []
p.on('pageerror', (e) => malos.push(String(e)))
p.on('console', (m) => m.type() === 'error' && malos.push(m.text()))
await p.goto(process.argv[2], { waitUntil: 'load' })
await p.mouse.move(500, 500)
await p.waitForFunction(() => document.documentElement.classList.contains('con3d') || !document.querySelector('.paso'), null, { timeout: 40000 })
await p.waitForTimeout(1500)
await p.evaluate(() => { window.__l = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => __l.push(Math.round(e.duration)))).observe({ type: 'longtask' }); window.__m = 0; new MutationObserver(() => { if (document.documentElement.style.getPropertyValue('--gota-mancha').includes('blob:')) __m++ }).observe(document.documentElement, { attributes: true }) })
const antes = await p.evaluate(() => document.documentElement.classList.contains('oscuro'))
await p.locator('button[aria-label*="tema" i], button[aria-label*="oscuro" i], button[aria-label*="claro" i]').first().click()
await p.waitForTimeout(700)
if (process.argv[3]) await p.screenshot({ path: process.argv[3] })
await p.waitForTimeout(2500)
console.log(JSON.stringify(await p.evaluate((a) => ({ cambio: document.documentElement.classList.contains('oscuro') !== a, mancha: __m > 0, limpio: !document.documentElement.classList.contains('tema-cambia'), largas: __l }), antes)), malos)
await cerrar()
