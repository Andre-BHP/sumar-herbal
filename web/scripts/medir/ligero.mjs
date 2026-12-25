// El celular ligero (src/patio/modo.js) con la tarjeta de video normal y con una frenada, y todo lo que decide solo.
// La tarjeta se frena de verdad: cada orden de dibujo del worker del 3D se repite FRENO veces (12). La página usa la misma tarjeta, así
// que también lo resiente, como en un teléfono. Uso: node scripts/medir/ligero.mjs URL_BASE [solo los casos que digan esto] [carpeta de fotos]
import { chromium } from '@playwright/test'

const [base, solo = '', carpeta] = process.argv.slice(2)
const FRENO = +(process.env.FRENO ?? 12)
const PREFIJO = `
self.__n = 1
for (const k of ['drawElements', 'drawArrays']) { const f = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { for (let i = 0; i < self.__n; i++) f.apply(this, a) } }
self.addEventListener('message', (e) => { if (e.data && e.data.frena != null) { e.stopImmediatePropagation(); self.__n = e.data.frena } });
`
let mal = 0
const di = (bien, que, dato = '') => { if (!bien) mal++; console.log(bien ? '  bien' : '  MAL ', que, dato) }
const con3d = (p) => p.evaluate(() => document.documentElement.classList.contains('con3d'))
const espera = (p, si, ms) => p.waitForFunction((si) => document.documentElement.classList.contains('con3d') === si && Math.round(performance.now()), si, { timeout: ms }).then((h) => h.jsonValue(), () => 0)
const memoria = (p) => p.evaluate(() => [JSON.parse(localStorage.getItem('sumar-3d') ?? 'null'), localStorage.getItem('sumar-vista')])
const recorre = (p, ms = 6000) => p.evaluate(async (ms) => {
  const H = document.querySelector('#todos').offsetTop - 10, l = []
  await new Promise((k) => { let t0 = performance.now(), u = t0; const q = (t) => { l.push(t - u); u = t; const a = Math.min(1, (t - t0) / ms); scrollTo({ top: H * a, behavior: 'instant' }); a < 1 ? requestAnimationFrame(q) : k() }; requestAnimationFrame(q) })
  return { cps: Math.round((l.length * 1000) / l.reduce((a, b) => a + b, 0)), peor: Math.round(Math.max(...l)), largas: l.filter((x) => x > 200).length }
}, ms)
const abre = async ({ freno = 1, tema = 'light', guardado = {}, ruta = '', ancho = 390, alto = 844, celular = true, sinReloj } = {}) => {
  const srv = await chromium.launchServer({ channel: 'msedge', headless: true, args: ['--ignore-gpu-blocklist'] }), b = await chromium.connect(srv.wsEndpoint())
  const ctx = await b.newContext({ colorScheme: tema, viewport: { width: ancho, height: alto }, deviceScaleFactor: celular ? 2 : 1, isMobile: celular, hasTouch: celular }), p = await ctx.newPage(), errores = [], pedidos = []
  p.on('pageerror', (e) => errores.push(e.message))
  p.on('request', (r) => pedidos.push(r.url()))
  await p.addInitScript(([g]) => {
    // Al navegador recién abierto le falta historia de red y a veces dice «3g»: con eso no se baja el 3D y el caso no prueba nada.
    const r = navigator.connection
    window.__red = r && `${r.effectiveType} ${r.downlink}`
    Object.defineProperty(navigator, 'connection', { value: { effectiveType: '4g', downlink: 10, saveData: false }, configurable: true })
    if (!sessionStorage.__ya) for (const [k, v] of Object.entries(g)) localStorage.setItem(k, v)
    sessionStorage.__ya = 1
    const W = window.Worker
    window.__w = []
    const patio = (u) => [...document.scripts].some((s) => s.textContent.includes('adelanta("' + new URL(u, location).pathname))
    window.Worker = class extends W { constructor(u, ...a) { super(patio(u) ? u + '?w' : u, ...a); if (patio(u)) window.__w.push(this) } }
  }, [guardado])
  await ctx.route(/\?w$/, async (r) => { const q = await r.fetch(); return r.fulfill({ response: q, body: PREFIJO.replace('__n = 1', '__n = ' + freno) + (await q.text()) }) })
  await p.goto(base + ruta, { waitUntil: 'load' })
  return { p, errores, pedidos, ctx, frena: (n) => p.evaluate((n) => window.__w.forEach((w) => w.postMessage({ frena: n })), n), fin: () => { di(!errores.length, 'sin errores', [...new Set(errores)].join(' | ').slice(0, 200)); srv.kill() } }
}
const lcp = (p) => p.evaluate(() => new Promise((k) => { let u = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => (u = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true }); const t0 = performance.now(), f = () => (u || performance.now() - t0 > 8000 ? setTimeout(() => k(Math.round(u) || 99999), 300) : setTimeout(f, 50)); f() }))
const casos = {
  async 'gráfica normal: pasa la prueba y entra solo'() {
    const s = await abre(), t = await espera(s.p, true, 30000), [m] = await memoria(s.p)
    di(t > 0, 'el 3D entra sin tocar nada', `a los ${t} ms`)
    di(m?.r === 'si', 'lo recuerda', JSON.stringify(m))
    const r = await recorre(s.p)
    di(r.largas === 0, 'desplaza con 3D', JSON.stringify(r))
    await s.p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await s.p.reload({ waitUntil: 'load' })
    console.log('       segunda visita: el 3D a los', await espera(s.p, true, 20000), 'ms, guardado:', JSON.stringify((await memoria(s.p))[0]))
    s.fin()
  },
  async 'gráfica frenada: no pasa, se queda en imágenes'() {
    for (const tema of ['light', 'dark']) {
      const s = await abre({ freno: FRENO, tema }), l = await lcp(s.p)
      di(l <= 2500, `portada visible (${tema})`, l + ' ms')
      const r = await recorre(s.p)
      di(r.cps >= 55 && r.largas === 0, 'desplaza al llegar', JSON.stringify(r))
      await s.p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      const m = await s.p.waitForFunction(() => localStorage.getItem('sumar-3d'), null, { timeout: 60000 }).then((h) => h.jsonValue(), () => 'null')
      di(JSON.parse(m)?.r === 'no', 'no pasa la prueba y lo recuerda', m)
      di(!(await con3d(s.p)), 'sigue con imágenes')
      await s.p.waitForTimeout(800)
      const r2 = await recorre(s.p)
      di(r2.cps >= 55 && r2.largas === 0, 'desplaza después de la prueba', JSON.stringify(r2))
      s.pedidos.length = 0
      await s.p.reload({ waitUntil: 'load' })
      await s.p.touchscreen.tap(195, 300)
      await s.p.waitForTimeout(5000)
      di(!s.pedidos.some((u) => /\?w$/.test(u)), 'en la siguiente visita no repite la prueba')
      s.fin()
    }
  },
  async 'baja a mitad del recorrido: se aligera y luego vuelven las imágenes'() {
    const s = await abre()
    di(await espera(s.p, true, 30000), 'el 3D entra', await s.p.evaluate(() => `red ${window.__red}, guardado ${localStorage.getItem('sumar-3d')}`))
    await s.p.evaluate(() => { window.__av = []; addEventListener('sumar:aviso', (e) => window.__av.push(e.detail)); document.querySelector('.portada').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })) })
    await s.p.waitForTimeout(2500)
    await s.frena(+(process.env.FRENO2 ?? 5))
    const t0 = Date.now()
    for (let k = 0; k < 6 && (await con3d(s.p)); k++) await recorre(s.p, 3000)
    di(!(await con3d(s.p)), 'regresa a las imágenes', `${Date.now() - t0} ms`)
    di((await s.p.evaluate(() => window.__av)).some((d) => d.nivel === 1), 'antes se aligeró')
    di((await memoria(s.p))[0]?.r === 'no', 'lo recuerda')
    const r = await recorre(s.p)
    di(r.cps >= 55, 'desplaza en imágenes', JSON.stringify(r))
    s.fin()
  },
  async 'botón: manda sobre la prueba y se recuerda'() {
    const s = await abre({ freno: 6, guardado: { 'sumar-vista': 'ligero' } }), b = s.p.locator('[data-modo]')
    await s.p.waitForTimeout(3000)
    di(!s.pedidos.some((u) => /\?w$/.test(u)), 'con «ligero» elegido no pide el 3D')
    di((await b.innerText()) === 'Ver en 3D', 'dice Ver en 3D', await b.innerText())
    const c = await b.boundingBox()
    di(c.height >= 44 && c.x >= 0 && c.x + c.width <= 390, 'mide y cabe', JSON.stringify(c))
    await b.click()
    di(await espera(s.p, true, 60000), 'el 3D entra aunque vaya lento')
    di((await b.innerText()) === 'Ver ligero', 'ahora dice Ver ligero', await b.innerText())
    di((await memoria(s.p))[1] === '3d', 'lo recuerda')
    await s.p.waitForTimeout(6000)
    di(await con3d(s.p), 'no se cierra solo')
    await b.click()
    di(!(await con3d(s.p)) && (await memoria(s.p))[1] === 'ligero', 'regresa a imágenes y lo recuerda')
    s.fin()
  },
  async 'recuerdo: caduca a los 7 días y al cambiar de versión'() {
    for (const [que, cambia] of [['8 días', (m) => ({ ...m, t: Date.now() - 8 * 864e5 })], ['otra versión', (m) => ({ ...m, v: 'vieja' })]]) {
      const s = await abre()
      await s.p.waitForFunction(() => localStorage.getItem('sumar-3d'), null, { timeout: 30000 })
      const [m] = await memoria(s.p)
      await s.p.evaluate((x) => localStorage.setItem('sumar-3d', x), JSON.stringify({ ...cambia(m), r: 'no' }))
      await s.p.reload({ waitUntil: 'load' })
      di(await espera(s.p, true, 30000), `${que}: repite la prueba`)
      s.fin()
    }
  },
  async 'panel ?medir=1'() {
    const n = await abre()
    await n.p.touchscreen.tap(195, 300)
    await n.p.waitForTimeout(3000)
    const de = async (s) => { const l = []; for (const u of new Set(s.pedidos.filter((u) => /\.js(\?|$)/.test(u)))) if ((await s.p.evaluate((u) => fetch(u).then((r) => r.text()), u)).includes('Sumar Herbal en este tel')) l.push(u); return l }
    di((await de(n)).length === 0, 'sin el parámetro no se baja nada de él')
    n.fin()
    const s = await abre({ ruta: '?medir=1', freno: +(process.env.FRENO3 ?? 1) })
    await s.p.waitForSelector('.medir', { timeout: 15000 })
    di((await de(s)).length >= 1, "con el parámetro sí")
    if (carpeta) await s.p.screenshot({ path: `${carpeta}/panel-barra.png` })
    s.pedidos.length = 0
    await s.p.locator('.medir [data-probar]').click()
    await s.p.waitForSelector('.medir[data-hoja]', { timeout: 90000 })
    if (carpeta) await s.p.screenshot({ path: `${carpeta}/panel-hoja.png` })
    const t = await s.p.locator('.medir').innerText()
    di(/Imágenes\s+3D/.test(t) && /Cuadros por segundo\s+\d+\s+\d+/.test(t), 'deja las dos cifras juntas')
    const cabe = await s.p.evaluate(() => { const c = document.querySelector('.medir'); return [c.scrollHeight, c.clientHeight, c.scrollWidth - c.clientWidth] })
    di(cabe[0] <= cabe[1] && cabe[2] <= 0, 'cabe en una captura', cabe.join(' '))
    di(!s.pedidos.some((u) => !u.startsWith(new URL(base).origin) && !/^(data|blob):/.test(u)), 'no manda nada fuera')
    di((await memoria(s.p))[1] === null, 'no cambia lo elegido')
    console.log(t.split('\n').map((x) => '       ' + x).join('\n'))
    s.fin()
  },
  async 'computadora: igual que antes'() {
    const s = await abre({ celular: false, ancho: 1440, alto: 900 })
    di(await espera(s.p, true, 30000), 'el 3D entra sin prueba')
    di((await memoria(s.p))[0] === null, 'no guarda nada')
    di(!(await s.p.locator('[data-modo]').isVisible()), 'sin botón')
    s.fin()
  },
}
for (const [n, f] of Object.entries(casos)) if (n.includes(solo)) { console.log(n); await f().catch((e) => di(false, e.message.split('\n')[0])) }
console.log(mal ? `${mal} MAL` : 'todo bien')
process.exit(mal ? 1 : 0)
