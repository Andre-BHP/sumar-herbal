// Banco de pruebas del 3D sin compilar la tienda: costo por cuadro y foto de cada vista, siempre en el mismo instante.
// Uso: node scripts/medir/banco.mjs carpeta-de-patio salida movil|escritorio [dia|noche] [CPU=1] [fotos|costo|todo] [vista,vista]
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import * as esbuild from 'esbuild'
import { abrir } from './navegador.mjs'

const [patio, salida, equipo, tema = 'dia', cpu = '1', que = 'todo', solo = ''] = process.argv.slice(2)
const movil = equipo === 'movil'
const aqui = path.resolve('scripts/medir')
const { outputFiles } = await esbuild.build({
  entryPoints: [path.join(aqui, 'banco-pagina.ts')], bundle: true, write: false, format: 'esm', minify: true, target: 'es2022',
  alias: { ESCENA: path.resolve(patio), '@': path.resolve('src') }, nodePaths: [path.resolve('node_modules')], define: { 'process.env.NEXT_PUBLIC_BASE_PATH': '""', 'process.env.NEXT_PUBLIC_DEMO': '"1"', 'process.env.NEXT_PUBLIC_URL_SITIO': '""' },
})
const html = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><style>@font-face{font-family:"Sansita Swashed";src:url(/fuentes/sansita-swashed-var.woff2);font-weight:300 900}@font-face{font-family:"Archivo Etiqueta";src:url(/fuentes/archivo-var.woff2);font-weight:100 900;font-stretch:62% 125%}body{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas></canvas><script type=module src=/banco.js></script>`
const s = http.createServer((q, r) => {
  const u = q.url.split('?')[0]
  if (u === '/favicon.ico') return r.end()
  if (u === '/') return r.setHeader('content-type', 'text/html').end(html)
  if (u === '/banco.js') return r.setHeader('content-type', 'text/javascript').end(outputFiles[0].text)
  const f = path.join('public', u)
  fs.existsSync(f) ? r.end(fs.readFileSync(f)) : r.writeHead(404).end()
}).listen(0)
const { ctx, p, cerrar } = await abrir(equipo)
p.on('pageerror', (e) => console.log('ERROR', String(e).slice(0, 300)))
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/X4122|X3595/.test(m.text()) && console.log(m.type(), m.text().slice(0, 300)))
await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'load' })
await p.waitForFunction(() => window.arma)
if (+cpu > 1) await (await ctx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +cpu })
const arranque = await p.evaluate(([m, n]) => window.arma(m, n), [movil, tema === 'noche'])
fs.mkdirSync(salida, { recursive: true })
const r = {}
for (const [n, v, ficha] of [['0', 0], ['1', 1], ['2', 2], ['3', 3], ['4', 4], ['5', 5], ['ficha', 3, true]]) {
  if (que === 'costo' || (solo && !solo.split(',').includes(n))) continue
  const png = await p.evaluate(async ([v, f]) => { await window.vista(v, f); return window.foto() }, [v, ficha])
  fs.writeFileSync(path.join(salida, `${equipo}-${tema}-${n}.png`), Buffer.from(png.split(',')[1], 'base64'))
}
for (const [n, a, b] of [['quieta0', 0, 0], ['quieta2', 2, 2], ['de1a2', 1, 2], ['de3a4', 3, 4]]) if (que !== 'fotos') r[n] = await p.evaluate(async ([a, b]) => { await window.vista(a); return window.costo(a, b) }, [a, b])
await cerrar()
s.close()
console.log(`${equipo} ${tema} cpu ${cpu}: arma en ${arranque} ms`)
for (const [k, v] of Object.entries(r)) console.log(`  ${k}: ${v.ms} ms (${Math.round(1000 / v.ms)} cuadros), js ${v.js} ms, ${v.calls} llamadas, ${Math.round(v.tri / 1000)} mil triángulos`)
process.exit(0)
