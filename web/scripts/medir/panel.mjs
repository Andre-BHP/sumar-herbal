// Velocidad del panel nuevo y del de Payload, con la misma base y las mismas cuentas de prueba.
//   node scripts/medir/panel.mjs http://localhost:3101 [nuevo,payload]
// Por pantalla: servidor (p50 y p95 de 20 vistas), contenido visible y JavaScript en PC y en celular medio (CPU 4x, 4G lenta),
// cambio de pantalla al tocar y pausas al escribir en la búsqueda.
import { chromium } from '@playwright/test'
import fs from 'node:fs'
const [U, cuales = 'nuevo,payload'] = process.argv.slice(2)
const datos = JSON.parse(fs.readFileSync('tests/datos-prueba.json', 'utf8')), clave = process.env.ADMIN_PRUEBA_CLAVE
const pc = (l, p) => l.sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))]
const b = await chromium.launch({ channel: 'msedge', headless: true })
const c0 = await b.newContext({ extraHTTPHeaders: { Origin: U } })
if (!(await c0.request.post(U + '/api/usuarios/login', { data: { email: datos.adminEmail, password: clave } })).ok()) throw new Error('no entró')
const estado = await c0.storageState()
const id = (await (await c0.request.get(U + '/api/pedidos?limit=1&depth=0&where[estado][equals]=preparando')).json()).docs[0].id
const RUTAS = {
  nuevo: { Hoy: ['/panel', '.siguiente h2'], Pedidos: ['/panel/pedidos', '.c-pedido a'], Todos: ['/panel/pedidos?ver=todos', '.c-pedido a'], Pedido: [`/panel/pedidos/${id}`, '.recibo'], Productos: ['/panel/productos', '.estante .nombre'], Clientes: ['/panel/clientes', '.c-nombre a'] },
  payload: { Hoy: ['/admin', '#tablero-titulo'], Pedidos: ['/admin/collections/pedidos', 'tbody tr td'], Pedido: [`/admin/collections/pedidos/${id}`, '#field-estado'] },
}
const PERFIL = { PC: { viewport: { width: 1440, height: 900 } }, Celular: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } }
for (const que of cuales.split(',')) {
  for (const [n, [ruta, sel]] of Object.entries(RUTAS[que])) {
    const t = []
    for (let i = 0; i < 21; i++) { const a = performance.now(); await (await c0.request.get(U + ruta)).body(); if (i) t.push(performance.now() - a) }
    let fila = `${que.padEnd(8)}${n.padEnd(9)} servidor p50 ${Math.round(pc([...t], 0.5))} p95 ${Math.round(pc(t, 0.95))} ms`
    for (const [pn, perfil] of Object.entries(PERFIL)) {
      const l = [], listo = []; let js = 0, total = 0
      for (let i = 0; i < 3; i++) {
        const c = await b.newContext({ ...perfil, storageState: estado }), p = await c.newPage(), s = await c.newCDPSession(p)
        const tam = {}, tipo = {}
        await s.send('Network.enable')
        s.on('Network.responseReceived', (e) => (tipo[e.requestId] = e.type)); s.on('Network.loadingFinished', (e) => (tam[e.requestId] = e.encodedDataLength))
        if (pn === 'Celular') { await s.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await s.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 }) }
        // El cuadro en que el contenido ya está pintado, visto desde la página y no desde Playwright.
        await p.addInitScript((sel) => { const f = () => { const n = document.querySelector(sel); if (n && n.getClientRects().length) requestAnimationFrame((t) => (window.__visto = t)); else requestAnimationFrame(f) }; requestAnimationFrame(f)
          // Ya responde: React tomó esa parte de la página y no queda tarea en curso.
          const g = () => { const n = document.querySelector(sel); if (n && n.getClientRects().length && Object.keys(n).some((k) => k.startsWith('__react'))) window.__listo = performance.now(); else setTimeout(g, 16) }; setTimeout(g, 16) }, sel)
        await p.goto(U + ruta, { waitUntil: 'commit' })
        await p.waitForSelector(sel, { state: 'visible', timeout: 60000 })
        await p.waitForFunction(() => window.__listo, null, { timeout: 60000 })
        await p.waitForLoadState('networkidle')
        const v = await p.evaluate(() => window.__visto)
        const lcp = await p.evaluate(() => new Promise((k) => { let u = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => (u = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true }); setTimeout(() => k(u), 200) }))
        l.push(Math.max(v, 0), lcp); listo.push(await p.evaluate(() => window.__listo))
        js = Object.entries(tam).filter(([r]) => tipo[r] === 'Script').reduce((a, [, x]) => a + x, 0); total = Object.values(tam).reduce((a, x) => a + x, 0)
        await c.close()
      }
      const vis = pc(l.filter((_, i) => i % 2 === 0), 0.5), lcp = pc(l.filter((_, i) => i % 2), 0.5)
      fila += ` | ${pn}: contenido ${(vis / 1000).toFixed(2)} s, LCP ${(lcp / 1000).toFixed(2)} s, responde ${(pc(listo, 0.5) / 1000).toFixed(2)} s, JS ${Math.round(js / 1024)} kB, total ${Math.round(total / 1024)} kB`
    }
    console.log(fila)
  }
  if (que !== 'nuevo') continue
  // Tocar «Pedidos» desde Hoy: cuándo responde algo y cuándo está la lista. Y escribir en la búsqueda.
  for (const [pn, perfil] of Object.entries(PERFIL)) {
    const c = await b.newContext({ ...perfil, storageState: estado }), p = await c.newPage(), s = await c.newCDPSession(p)
    if (pn === 'Celular') await s.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const res = [], con = []
    for (let i = 0; i < 4; i++) {
      await p.goto(U + '/panel', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500)
      const r = await p.evaluate(() => new Promise((k) => {
        const a = [...document.querySelectorAll('a[href="/panel/pedidos"]')].find((x) => x.offsetParent || x.getClientRects().length), t0 = performance.now(); let r = 0
        const f = () => { if (!r && (!document.querySelector('.siguiente') || a.getAttribute('aria-current') || a.dataset.va)) r = performance.now() - t0; document.querySelector('.tabla') ? k([r, performance.now() - t0]) : requestAnimationFrame(f) }
        a.click(); requestAnimationFrame(f)
      }))
      if (i) { res.push(r[0]); con.push(r[1]) }
    }
    await p.goto(U + '/panel/pedidos?ver=todos', { waitUntil: 'networkidle' })
    await p.evaluate(() => { window.__l = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__l.push(Math.round(e.duration)))).observe({ type: 'longtask' }) })
    await p.locator('input[type=search]').pressSequentially('hernandez', { delay: 90 })
    const t0 = Date.now(); await p.waitForFunction(() => { const f = [...document.querySelectorAll('.c-pedido a')]; return f.length && f.every((x) => /hern[aá]ndez/i.test(x.textContent)) }); const b1 = Date.now() - t0
    await p.waitForTimeout(400)
    console.log(`${que.padEnd(8)}${pn}: tocar Pedidos responde ${Math.round(pc(res, 0.5))} ms, lista ${Math.round(pc(con, 0.5))} ms; buscar ${b1} ms tras la última letra; pausas al escribir ${JSON.stringify(await p.evaluate(() => window.__l))}`)
    await c.close()
  }
}
await b.close()
