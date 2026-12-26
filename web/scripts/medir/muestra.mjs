// Recorre el panel de muestra (GitHub Pages) como una persona: todas las pantallas y un pedido de principio a fin.
//   node scripts/medir/muestra.mjs http://localhost:4140/sumar-herbal/ [carpeta de capturas]
import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const [U, dir] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge', headless: true })
let faltas = 0
const mal = (...t) => (faltas++, console.log('FALTA', ...t))
const abre = async (w, tema) => {
  const m = w < 700, c = await b.newContext({ viewport: { width: w, height: m ? 844 : 900 }, deviceScaleFactor: m ? 2 : 1, isMobile: m, hasTouch: m, colorScheme: tema }), p = await c.newPage()
  p.on('console', (x) => x.type() === 'error' && mal(w, tema, p.url(), x.text().slice(0, 200))); p.on('pageerror', (x) => mal(w, tema, p.url(), String(x).slice(0, 300)))
  p.on('response', (r) => r.status() >= 400 && mal(r.status(), r.url())); p.on('request', (r) => !/^(data|blob):/.test(r.url()) && !r.url().startsWith(new URL(U).origin) && mal('sale del sitio', r.url())); p.on('request', (r) => !/^(GET|HEAD)$/.test(r.method()) && mal('manda datos', r.url()))
  return [c, p]
}
// El HTML exportado no conoce lo que va después de «?»: la vista pedida aparece cuando arranca React.
const arranca = (p) => p.waitForFunction(() => { const x = document.querySelector('.vistas'); return x && Object.keys(x).some((k) => k.startsWith('__reactProps')) }).then(() => p.waitForTimeout(400))
const RUTAS = ['', 'pedidos/', 'pedidos/?ver=enviar', 'pedidos/?ver=todos', 'pedidos/183/', 'pedidos/176/', 'productos/', 'productos/1/', 'productos/nuevo/', 'fotos/', 'clientes/', 'cupones/', 'envios/', 'equipo/', 'bitacora/', 'entrar/', 'etiquetas/?ids=183,182', 'pedido/183/']
for (const [w, tema] of [[390, 'light'], [1440, 'light'], [390, 'dark'], [320, 'light']]) {
  const [c, p] = await abre(w, tema)
  for (const r of RUTAS) {
    await p.goto(U + 'panel/' + r, { waitUntil: 'load' }); await p.waitForTimeout(700)
    const i = await p.evaluate(() => ({ h1: document.querySelector('h1')?.innerText, sobra: document.documentElement.scrollWidth - innerWidth, largo: document.querySelector('main')?.innerText.length ?? 0 }))
    if (!i.h1 || i.sobra > 0 || i.largo < 40) mal(w, tema, r, JSON.stringify(i))
    const ax = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    if (ax.violations.length) mal(w, tema, r, 'axe', ax.violations.map((v) => v.id + ' ' + v.nodes[0].target).join())
    if (dir) await p.screenshot({ path: `${dir}/${w}-${tema}-${r.replace(/\W+/g, '_') || 'hoy'}.png` })
  }
  await c.close()
}
for (const w of [390, 1440]) {
  const [c, p] = await abre(w, 'light'), paso = async (n, f) => { try { await f(); console.log(w, 'bien', n) } catch (e) { mal(w, n, String(e).slice(0, 300)); if (dir) await p.screenshot({ path: `${dir}/falla-${w}.png` }) } }
  await p.goto(U + 'panel/', { waitUntil: 'load' }); await p.waitForTimeout(800)
  let quien
  await paso('empezar a preparar desde Hoy', async () => { quien = await p.locator('.siguiente h2').innerText(); await p.getByRole('button', { name: 'Empezar a preparar' }).click(); await p.waitForFunction((q) => document.querySelector('.siguiente h2')?.innerText !== q, quien, { timeout: 5000 }) })
  await paso('deshacer', async () => { await p.getByRole('button', { name: 'Deshacer' }).first().click(); await p.waitForFunction((q) => document.querySelector('.siguiente h2')?.innerText === q, quien, { timeout: 5000 }) })
  await paso('marcar enviado con guía', async () => {
    await p.goto(U + 'panel/pedidos/?ver=enviar', { waitUntil: 'load' }); await arranca(p); await p.locator('.c-pedido a').first().click(); await p.locator('.sigue').waitFor()
    await p.getByRole('button', { name: 'Falta el número de guía' }).click(); await p.getByLabel('Número de guía').fill('7001234567'); await p.getByRole('button', { name: 'Marcar como enviado' }).click(); await p.locator('.bajo-titulo').getByText('Enviado').waitFor({ timeout: 5000 }); await p.waitForTimeout(9000)
    if (!/7001234567/.test(await p.locator('main').innerText())) throw new Error('no quedó la guía')
  })
  await paso('buscar un cliente sin acentos', async () => { await p.goto(U + 'panel/pedidos/?ver=todos', { waitUntil: 'load' }); await arranca(p); const n = (await p.locator('.c-pedido a').first().innerText()).split(' ').at(-1); await p.locator('.pedidos input[type=search]').fill(n.normalize('NFD').replace(/[\u0300-\u036f]/g, '')); await p.waitForFunction((n) => { const l = [...document.querySelectorAll('.c-pedido a')]; return l.length && l.every((x) => x.innerText.includes(n)) }, n, { timeout: 5000 }) })
  await paso('cambiar de vista', async () => { await p.goto(U + 'panel/pedidos/', { waitUntil: 'load' }); await p.locator('.vistas a').last().click(); await p.waitForURL(/ver=todos/); await p.locator('.c-pedido a').first().waitFor() })
  await paso('ir a Productos sin recargar', async () => { await p.evaluate(() => (window.__sigue = 1)); await p.locator('nav a[href*="/panel/productos"]:visible').first().click(); await p.locator('.estante .nombre').first().waitFor(); if (!(await p.evaluate(() => window.__sigue))) throw new Error('recargó la página') })
  await c.close()
}
console.log(faltas ? `${faltas} faltas` : 'todo bien')
await b.close()
process.exitCode = faltas ? 1 : 0
