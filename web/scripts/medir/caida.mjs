// Tira el 3D a propósito y comprueba que la página sigue: imagen fija, sin errores, y se puede elegir, ver de cerca,
// agregar a la bolsa y llegar al pago. Uso: node scripts/medir/caida.mjs BASE/ [carpeta de fotos] [solo los casos que digan esto]
import { chromium } from '@playwright/test'

const [base, carpeta, solo = ''] = process.argv.slice(2)
// Se inyecta en el worker para poder tirarlo desde fuera.
const TIRA = `
const _p = OffscreenCanvas.prototype.getContext; let _gl
OffscreenCanvas.prototype.getContext = function (t, ...a) { const g = _p.call(this, t, ...a); if (/webgl/.test(t) && g) _gl = g; return g }
self.addEventListener('message', (e) => {
  if (!e.data || !e.data.tira) return
  e.stopImmediatePropagation()
  if (e.data.tira === 'contexto') _gl.getExtension('WEBGL_lose_context').loseContext()
  if (e.data.tira === 'error') setTimeout(() => { throw new Error('error a propósito en el worker') })
  if (e.data.tira === 'colgado') for (;;);
});
`
const casos = [
  ['sin WebGL', { webgl: false }],
  ['el worker no carga', { sinWorker: true }],
  ['contexto perdido una vez', { tira: 'contexto', veces: 1 }],
  ['contexto perdido siempre', { tira: 'contexto', veces: 4 }],
  ['error en el worker', { tira: 'error', veces: 4 }],
  ['worker colgado', { tira: 'colgado', veces: 4 }],
  ['tarjeta de video reiniciada', { gpu: true }],
]
let mal = 0
const di = (bien, que, dato = '') => { if (!bien) mal++; console.log(bien ? '  bien' : '  MAL ', que, dato) }
for (const [nombre, c] of casos.filter(([n]) => n.includes(solo))) {
  const srv = await chromium.launchServer({ channel: 'msedge', headless: true, args: c.webgl === false ? ['--disable-gpu', '--disable-3d-apis'] : [] })
  const b = await chromium.connect(srv.wsEndpoint())
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
  const p = await ctx.newPage(), notas = [], errores = []
  p.on('crash', () => errores.push('CAÍDA DE LA PÁGINA'))
  p.on('pageerror', (e) => errores.push(e.message))
  p.on('console', (m) => /3D/.test(m.text()) && notas.push(m.text().slice(0, 110)))
  await p.addInitScript(() => {
    const W = window.Worker
    window.__w = []
    window.Worker = class extends W { constructor(u, ...a) { super(u + '?w', ...a); window.__w.push(this) } }
  })
  // A los workers (marcados con ?w) se les antepone TIRA; el de la mancha no usa WebGL.
  await ctx.route(/\?w$/, async (r) => {
    if (c.sinWorker) return r.abort()
    if (!c.tira) return r.continue()
    const q = await r.fetch()
    return r.fulfill({ response: q, body: TIRA + (await q.text()) })
  })
  console.log(nombre)
  await p.goto(base, { waitUntil: 'load' })
  await p.waitForTimeout(800)
  await p.mouse.move(30, 300)
  const con3d = () => p.evaluate(() => document.documentElement.classList.contains('con3d'))
  const espera3d = (ms) => p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: ms }).then(() => true, () => false)
  if (c.tira) {
    di(await espera3d(40000), 'el 3D abrió antes de tirarlo')
    for (let n = 0; n < c.veces; n++) {
      if (!(await con3d())) break
      await p.evaluate((tira) => window.__w.forEach((w) => w.postMessage({ tira })), c.tira)
      const cayo = await p.waitForFunction(() => !document.documentElement.classList.contains('con3d'), null, { timeout: 25000 }).then(() => true, () => false)
      di(cayo, `caída ${n + 1}: vuelve la imagen fija`)
      if (n === 0 && carpeta) await p.screenshot({ path: `${carpeta}/caida-${c.tira}.png` })
      if (!cayo) break
      const volvio = await espera3d(20000)
      console.log(`       ${volvio ? 'el 3D volvió a abrir' : 'se queda la imagen fija'}`)
    }
  } else if (c.gpu) {
    di(await espera3d(40000), 'el 3D abrió')
    const nav = await b.newBrowserCDPSession()
    await nav.send('Browser.crashGpuProcess').catch((e) => console.log('       ', e.message.slice(0, 90)))
    await p.waitForTimeout(3000)
    console.log(`       a los 3 s ${(await con3d()) ? 'hay 3D' : 'imagen fija'}; ${(await espera3d(25000)) ? 'termina con 3D' : 'termina con imagen fija'}`)
  } else {
    const abrio = await espera3d(c.webgl === false ? 25000 : 40000)
    if (c.webgl === false) di(!abrio, 'se queda la imagen fija')
    else di(abrio, 'el 3D abre en la página')
  }
  const ve = await p.evaluate(() => {
    const e = [...document.querySelectorAll('.escena canvas, .escena img')].filter((x) => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return r.width > 300 && s.visibility !== 'hidden' && +s.opacity > 0.5 && s.display !== 'none' && (x.tagName === 'CANVAS' || x.naturalWidth > 0) })
    return e.map((x) => x.tagName)
  })
  di(ve.length > 0, 'se ve el patio', ve.join(' '))
  const paso = async (que, f) => { try { await f(); di(true, que) } catch (e) { di(false, que, e.message.split('\n')[0]) } }
  await paso('saltar a Tinturas', async () => {
    await p.locator('.ruta a').nth(1).click()
    await p.waitForFunction(() => document.querySelector('.paso.activo')?.id === 'tinturas', null, { timeout: 6000 })
    await p.waitForTimeout(1500)
  })
  if (carpeta) await p.screenshot({ path: `${carpeta}/${nombre.replace(/ /g, '-')}.png` })
  await paso('siguiente producto', () => p.locator('#tinturas [data-ir="1"]').click({ timeout: 6000 }))
  await paso('ver de cerca y cerrar', async () => {
    await p.locator('#tinturas [data-ficha]').click({ timeout: 6000 })
    await p.waitForSelector('dialog[open]', { timeout: 6000 })
    await p.waitForTimeout(900)
    const v = await p.evaluate(() => { const g = document.querySelector('#ficha .giro'), i = g.querySelector('img'); return { con: document.documentElement.classList.contains('con3d'), apagado: g.disabled, foto: i.checkVisibility() && i.naturalWidth > 0, alt: i.alt, nombre: document.querySelector('#ficha h2').textContent } })
    if (v.con ? v.foto || v.apagado : !v.foto || !v.apagado || v.alt !== v.nombre) throw new Error('la ficha no enseña el producto: ' + JSON.stringify(v))
    if (carpeta) await p.screenshot({ path: `${carpeta}/ficha-${nombre.replace(/ /g, '-')}.png` })
    await p.keyboard.press('Escape')
    await p.waitForTimeout(700)
  })
  await paso('agregar a la bolsa', async () => {
    await p.locator('#tinturas .agregador button').first().click({ timeout: 6000 })
    await p.waitForFunction(() => JSON.stringify(localStorage).includes('cantidad') || /[1-9]/.test(document.querySelector('.barra .cuenta, [data-cuenta]')?.textContent ?? ''), null, { timeout: 6000 })
  })
  await paso('llegar al pago', async () => {
    await p.goto(base + 'checkout/')
    await p.waitForFunction(() => /Total/i.test(document.body.innerText) && /\$\d/.test(document.body.innerText), null, { timeout: 10000 })
  })
  di(!errores.length, 'sin errores', [...new Set(errores)].join(' | ').slice(0, 250))
  console.log('       avisos:', [...new Set(notas)].join(' | ') || 'ninguno')
  srv.kill()
}
console.log(mal ? `${mal} MAL` : 'todo bien')
process.exit(mal ? 1 : 0)
