// Sirve la demostración (../sitio) como GitHub Pages: con gzip, 404.html y la base /sumar-herbal.
// Uso: node scripts/medir/servir.mjs [carpeta=../sitio] [puerto=4100]
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import zlib from 'node:zlib'

const raiz = path.resolve(process.argv[2] ?? '../sitio')
const puerto = +(process.argv[3] ?? 4100)
const BASE = '/sumar-herbal'
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', txt: 'text/plain', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', ico: 'image/x-icon', webmanifest: 'application/manifest+json' }
http
  .createServer((q, r) => {
    const ruta = decodeURIComponent(new URL(q.url, 'http://x').pathname)
    // Fuera de la base, 404 como en Pages: así se nota una dirección que la olvidó.
    let f = path.join(raiz, ruta.startsWith(BASE + '/') || ruta === BASE ? ruta.slice(BASE.length) : 'no-existe')
    if (!f.startsWith(raiz)) return r.writeHead(403).end()
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
    const hay = fs.existsSync(f)
    if (!hay) f = path.join(raiz, '404.html')
    const ext = path.extname(f).slice(1)
    const cabeza = { 'content-type': TIPOS[ext] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }
    let cuerpo = fs.readFileSync(f)
    if (/^(html|js|css|json|txt|svg|webmanifest)$/.test(ext)) { cuerpo = zlib.gzipSync(cuerpo); cabeza['content-encoding'] = 'gzip' }
    r.writeHead(hay ? 200 : 404, cabeza).end(cuerpo)
  })
  .listen(puerto, () => console.log(`http://localhost:${puerto}${BASE}/`))
