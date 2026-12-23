// Banco del 3D: abre solo el worker del patio (sin la página) en tamaño de celular y dice cuánto tarda cada etapa.
// Sirve para probar un cambio en segundos, sin compilar la tienda. Uso: node scripts/medir/banco.mjs [veces=3] [FUENTE=src/patio]
//   LUGAR=2 (patio en el que se abre) NOCHE=1 FOTO=archivo.png PC=1 PROGRAMAS=1 (tiempo de cada programa)
import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const [veces = '3', fuente = 'src/patio'] = process.argv.slice(2)
const pc = !!process.env.PC
const r = await build({ entryPoints: [path.join(fuente, 'patio.worker.js')], bundle: true, minify: true, write: false, format: 'iife', nodePaths: [path.resolve('node_modules')], define: { 'process.env.NODE_ENV': '"production"' } })
const codigo = r.outputFiles[0].contents
const datos = await build({ stdin: { contents: `export * from './datos.js'`, resolveDir: path.resolve(fuente) }, bundle: true, write: false, format: 'iife', globalName: 'D' })
const html = `<!doctype html><meta name=viewport content="width=device-width"><style>html,body{margin:0;height:100%}canvas{width:100%;height:100vh;display:block}</style><canvas></canvas><script>${datos.outputFiles[0].text}</script>`
const tipo = { '.woff2': 'font/woff2', '.webp': 'image/webp', '.bin': 'application/octet-stream' }
const srv = http.createServer((q, s) => {
  const u = q.url.split('?')[0]
  if (u === '/') return s.writeHead(200, { 'content-type': 'text/html' }).end(html)
  if (u === '/w.js') return s.writeHead(200, { 'content-type': 'text/javascript' }).end(codigo)
  const f = path.resolve('public' + u)
  fs.existsSync(f) ? s.writeHead(200, { 'content-type': tipo[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f)) : s.writeHead(404).end()
}).listen(0)
const base = `http://localhost:${srv.address().port}/`
const med = (l) => [...l].sort((a, b) => a - b)[l.length >> 1]
const todo = {}
for (let n = 0; n < +veces; n++) {
  const bs = await chromium.launchServer({ channel: 'msedge', headless: true, args: ['--ignore-gpu-blocklist'] }), b = await chromium.connect(bs.wsEndpoint())
  const ctx = await b.newContext(pc ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), p = await ctx.newPage()
  p.on('console', (m) => /error|warn/.test(m.type()) && console.log('  consola', m.text().slice(0, 300)))
  await p.goto(base); await p.waitForTimeout(400)
  const m = await p.evaluate(async ({ pc, noche, lugar, programas }) => {
    const c = document.querySelector('canvas'), t0 = performance.now(), w = new Worker('/w.js')
    const fuera = c.transferControlToOffscreen()
    const slugs = D.PRODUCTOS.map((p) => p.slug)
    const listo = new Promise((ok) => (w.onmessage = ({ data: d }) => { if (d.listo) ok([]); if (d.error || d.cae) ok([['ERROR ' + (d.error ?? d.cae), 0]]); (window.msj ??= []).push([Object.keys(d)[0], Math.round(performance.now() - t0)]) }))
    w.postMessage({ crear: { slugs, base: location.origin, opciones: { movil: !pc, quieto: false, noche, lugar }, lienzo: fuera, medidas: { ancho: innerWidth, alto: innerHeight, dpr: devicePixelRatio } } }, [fuera])
    window.w = w; window.t0 = performance.timeOrigin + t0
    const e = await listo
    return [...e, ['VISTO', Math.round(performance.now() - t0)]]
  }, { pc, noche: !!process.env.NOCHE, lugar: +(process.env.LUGAR ?? 0) })
  if (process.env.ESPERA) await p.waitForTimeout(+process.env.ESPERA)
  const t0 = await p.evaluate(() => window.t0)
  const marcas = await p.workers()[0]?.evaluate((t0) => performance.getEntriesByType('mark').map((x) => [x.name.replace('patio:', ''), Math.round(performance.timeOrigin + x.startTime - t0), x.detail]), t0).catch(() => [])
  for (const [k, v] of [...m, ...(marcas ?? [])]) (todo[k] ??= []).push(v)
  if (process.env.FOTO && !n) { await p.waitForTimeout(+(process.env.TARDE ?? 1500)); await p.screenshot({ path: process.env.FOTO }) }
  bs.kill()
}
console.log(Object.entries(todo).map(([k, v]) => [k, med(v)]).sort((a, b) => a[1] - b[1]).map((x) => x.join(' ')).join(' | '), ` VISTO: [${todo.VISTO}]`)
process.exit(0)
