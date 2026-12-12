// Uso: node ver.mjs <carpeta> <ancho>x<alto> [tomas] [x = sin axe]. Recorre d.html con scroll real, captura y revisa.
import { createRequire } from 'node:module'
const req = createRequire('C:/Users/andre/OneDrive/Documentos/Proyectos/SumarHerbal/web/package.json'), { chromium } = req('@playwright/test')
const [D, tam, tomas = '0,1,2,3,4,5,f,b,t,p', sinAxe] = process.argv.slice(2), [w, h] = tam.split('x').map(Number), cel = Math.min(w, h) < 700 && w < 1000
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: cel, isMobile: cel, deviceScaleFactor: cel ? 2 : 1 })
p.on('console', m => { if (!/X4122|X3595|lazily/.test(m.text())) console.log(m.type(), m.text().slice(0, 300)) }); p.on('pageerror', e => console.log('ERROR', e.stack.slice(0, 500)))
const TEMA = process.env.TEMA; if (TEMA) await p.addInitScript(t => localStorage.setItem('sumar-tema', t), TEMA)
const t0 = Date.now(); await p.goto('file:///C:/Users/andre/OneDrive/Documentos/Proyectos/SumarHerbal/muestras/d.html')
await p.waitForFunction(() => window.patio, null, { timeout: 60000 }); console.log(tam, 'escena lista en', Date.now() - t0, 'ms'); await p.waitForTimeout(3600)
const foto = n => p.screenshot({ path: `${D}/${n}-${w}${TEMA ? '-' + TEMA : ''}.png` }), ir = async y => { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(2300) }
const alto = await p.evaluate(() => document.querySelector('.paso').offsetHeight), tope = () => p.evaluate(() => document.querySelector('#todos').offsetTop)
if (!sinAxe) await p.addScriptTag({ path: req.resolve('axe-core/axe.min.js') })
const axe = async n => { if (sinAxe) return; const r = await p.evaluate(() => axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] })); if (r.violations.length) console.log('axe', n, r.violations.map(v => v.id + ': ' + v.nodes.slice(0, 3).map(n => n.target).join(' ')).join(' | ')); else console.log('axe', n, 'limpio') }
// ¿algún texto cortado, menor a 13 px o fuera de la pantalla?
const texto = n => p.evaluate(n => {
  const mal = [], d = document.querySelector('dialog[open]') || document.body
  for (const e of d.querySelectorAll('h1,h2,h3,p,dt,dd,button,a,span,li,b')) {
    if (![...e.childNodes].some(k => k.nodeType === 3 && k.data.trim()) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (c.clipPath !== 'none' || r.bottom < 0 || r.top > innerHeight) continue
    if (parseFloat(c.fontSize) < 13) mal.push('chico ' + c.fontSize + ' ' + e.textContent.slice(0, 24)); if (!e.closest('.nichos') && (r.left < -1 || r.right > innerWidth + 1)) mal.push('fuera ' + e.textContent.slice(0, 24)); if (e.scrollWidth > e.clientWidth + 2 && c.display !== 'inline') mal.push('cortado ' + e.textContent.slice(0, 24))
  }
  const q = document.querySelector('.activo .lamina'); if (q && d === document.body && q.scrollHeight > q.clientHeight + 2) mal.push(`letrero con scroll ${q.scrollHeight}/${q.clientHeight}`)
  return n + ': ' + ([...new Set(mal)].slice(0, 6).join('; ') || 'bien')
}, n).then(s => { if (!s.endsWith('bien')) console.log('texto', s) })
const rev = async n => { await foto(n); await texto(n); await axe(n) }
for (const t of tomas.split(',')) {
  if (/^\d$/.test(t)) { await ir(Number(t) * alto + (Number(t) ? alto * 0.18 : 0)); await rev('p' + t) }
  if (t === 'f') { await ir(2.18 * alto); await p.click('#tinturas [data-ir="1"]'); await p.waitForTimeout(1800); await foto('cambio'); await p.click('#tinturas [data-ficha]'); await p.waitForTimeout(1900); await rev('ficha'); await p.click('#ficha .boton[data-mas]'); await p.click('#ficha [data-cierra]'); await p.waitForTimeout(800) }
  if (t === 'b') { await p.click('[data-bolsa]'); await p.waitForTimeout(800); await rev('bolsa'); await p.click('#bolsa [data-cierra]') }
  if (t === 't') { await ir(await tope()); await rev('todos'); await ir(await tope() + h); await rev('todos2') }
  if (t === 'p') { await ir(1e6); await rev('pie') }
}
console.log(JSON.stringify(await p.evaluate(() => ({ escala: patio.info().escala, lateral: document.documentElement.scrollWidth - innerWidth, rotas: [...document.images].filter(i => i.complete && !i.naturalWidth).length }))))
await b.close()
