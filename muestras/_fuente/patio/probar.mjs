// Prueba lo que hace d.html: bolsa, buscador, filtros, ficha, teclado, texto al 200 %, movimiento reducido y equipo sin WebGL.
import { createRequire } from 'node:module'
const { chromium } = createRequire('C:/Users/andre/OneDrive/Documentos/Proyectos/SumarHerbal/web/package.json')('@playwright/test')
const U = 'file:///C:/Users/andre/OneDrive/Documentos/Proyectos/SumarHerbal/muestras/d.html', D = process.argv[2]; let mal = 0
const ok = (n, v, x = true) => { const b = JSON.stringify(v) === JSON.stringify(x); if (!b) mal++; console.log(b ? 'bien ' : 'FALLA', n, b ? '' : JSON.stringify(v)) }
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
const abre = async (o = {}) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }), p = await c.newPage(); p.on('pageerror', e => { mal++; console.log('ERROR', e.message) }); await p.goto(U); await p.waitForFunction(() => window.patio, null, { timeout: 60000 }); await p.waitForTimeout(3200); return p }
{
  const p = await abre(), alto = await p.evaluate(() => document.querySelector('.paso').offsetHeight), n = () => p.textContent('[data-n]'), y = () => p.evaluate(() => scrollY)
  await p.mouse.click(330, 640); await p.waitForTimeout(1800); ok('tocar un patio desde arriba entra', (await y()) > alto * 0.9)
  await p.evaluate(h => scrollTo({ top: h * 1.18, behavior: 'instant' }), alto); await p.waitForTimeout(2200)
  await p.click('#microdosis [data-ir="1"]'); ok('flecha cambia de producto', await p.textContent('#microdosis h2'), 'Ciclo Menstrual')
  await p.click('#microdosis [data-slug=propoleo-natural]'); await p.waitForTimeout(1500); ok('nicho cambia de producto', await p.textContent('#microdosis h2'), 'Propóleo Natural'); if (D) await p.screenshot({ path: `${D}/propoleo.png` })
  const fr = await p.evaluate(([w, h]) => { for (let y = h * 0.25; y < h * 0.9; y += 10) for (let x = 10; x < w * 0.6; x += 10) { const a = x / w * 2 - 1, b = 1 - y / h * 2; if (patio.toca(0, a, b) && !patio.elegir(0, a, b)) return [x, y] } return [560, 560] }, [p.viewportSize().width, p.viewportSize().height])
  await p.mouse.click(fr[0], fr[1]); await p.waitForTimeout(900); ok('tocar el frasco abre la ficha', await p.evaluate(() => document.querySelector('#ficha').open))
  await p.focus('.giro'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Escape'); ok('Escape la cierra', await p.evaluate(() => !document.querySelector('#ficha').open)); await p.waitForTimeout(700)
  await p.click('#microdosis .boton[data-mas]'); await p.waitForTimeout(1000); ok('agregar suma', await n(), '1'); ok('el foco pasa al contador', await p.evaluate(() => document.activeElement.matches('.contador [data-mas]')))
  await p.keyboard.press('Enter'); ok('sumar con teclado', await n(), '2')
  await p.evaluate(() => scrollTo({ top: document.querySelector('#todos').offsetTop, behavior: 'instant' })); await p.waitForTimeout(400)
  const vis = () => p.$$eval('.pieza:not([hidden])', l => l.length); ok('28 productos', await vis(), 28)
  for (const [f, c] of [['microdosis', 13], ['tinturas', 4], ['cuidado', 5], ['cbd', 2], ['aromaterapia', 4]]) { await p.click(`.filtros [data-f=${f}]`); ok('filtro ' + f, await vis(), c) }
  await p.click('.filtros [data-f=""]'); await p.fill('.busca input', 'propoleo'); ok('busca sin acento', await vis(), 1); await p.fill('.busca input', 'zzz'); ok('sin resultados avisa', await p.isVisible('.nada')); await p.click('[data-limpia]'); ok('ver todos', await vis(), 28)
  await p.locator('.pieza[data-slug=desodorante-de-coco-roll-on-60g] .vitrina').scrollIntoViewIfNeeded(); const antes = await y(); for (const s of ['lubrisex-natural', 'unguento-analgesico-cbd', 'crema-corporal-humectante-250g', 'desodorante-de-coco-roll-on-60g']) { await p.click(`.pieza[data-slug=${s}] .vitrina`); await p.waitForTimeout(2400); if (D) await p.screenshot({ path: `${D}/f-${s.slice(0, 5)}.png` }); await p.click('#ficha [data-cierra]') }
  await p.waitForTimeout(400); ok('la ficha regresa al mismo lugar', Math.abs((await y()) - antes) < 900 && (await y()) > alto * 5)
  await p.click('[data-bolsa]'); ok('subtotal 2 x 190', await p.textContent('[data-sub]'), '$380'); ok('pedido de WhatsApp', decodeURIComponent(await p.getAttribute('[data-wa]', 'href')).includes('2 x Propóleo Natural, $380'))
  await p.reload(); await p.waitForTimeout(2500); ok('la bolsa se conserva', await n(), '2'); await p.click('[data-bolsa]'); await p.click('.cosas [data-menos]'); await p.click('.cosas [data-menos]'); ok('vaciar muestra las puertas', await p.isVisible('.vacia .puerta')); if (D) { await p.waitForTimeout(500); await p.screenshot({ path: `${D}/vacia.png` }) }
  await p.context().close()
}
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const p = await abre({ viewport: { width: w, height: h } }); await p.addStyleTag({ content: 'html{font-size:200%!important}' }); await p.waitForTimeout(400)
  ok(`texto al 200 % en ${w}: sin scroll lateral`, await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
  await p.evaluate(() => scrollTo({ top: document.querySelector('.paso').offsetHeight * 1.18, behavior: 'instant' })); await p.waitForTimeout(2200); if (D) await p.screenshot({ path: `${D}/doble-${w}.png` })
  await p.evaluate(() => document.querySelector('#microdosis .boton[data-mas]').scrollIntoView({ block: 'nearest', behavior: 'instant' })); await p.waitForTimeout(600); if (D) await p.screenshot({ path: `${D}/doble-b-${w}.png` })
  ok('el botón y la bolsa se alcanzan', await p.evaluate(() => { const z = document.querySelector('[data-bolsa]').getBoundingClientRect(); if (z.right > innerWidth) return false; const q = document.querySelector('#microdosis .boton[data-mas]').getBoundingClientRect(); return q.top >= -1 && q.bottom <= innerHeight + 1 })); await p.context().close()
}
{ const p = await abre({ reducedMotion: 'reduce' }); await p.click('.titular .puerta:nth-child(4)'); await p.waitForTimeout(900); ok('movimiento reducido: llega sin animar', [await p.evaluate(() => document.getAnimations().length), await p.textContent('.activo h2')], [0, 'Cannabidiol Full Spectrum 100 mg']) }
await b.close()
{
  const c = await chromium.launch({ channel: 'msedge', args: ['--disable-gpu', '--disable-3d-apis'] }), p = await c.newPage({ viewport: { width: 1440, height: 900 } }); p.on('pageerror', e => { mal++; console.log('ERROR', e.message) })
  await p.goto(U); await p.waitForTimeout(1500); await p.click('.titular .puerta:nth-child(3)'); await p.waitForTimeout(2000); ok('sin WebGL: imagen fija del patio', [await p.evaluate(() => !!window.patio), await p.$$eval('.escena img', l => l.findIndex(i => i.classList.contains('ve')))], [false, 3]); if (D) await p.screenshot({ path: `${D}/sin3d.png` }); await c.close()
}
console.log(mal ? mal + ' fallas' : 'todo bien')
