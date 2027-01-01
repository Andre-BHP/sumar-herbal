// Sirve el repositorio en 127.0.0.1 para probar la muestra (los módulos no abren desde archivo).
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'
const R = path.resolve('../..'), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' }
export const sirve = puerto => new Promise(ok => { const s = http.createServer((q, r) => {
  const f = path.join(R, decodeURIComponent(q.url.split('?')[0])), x = path.extname(f); if (!f.startsWith(R) || !T[x] || !fs.existsSync(f)) return r.writeHead(404).end()
  let b = fs.readFileSync(f); const h = { 'content-type': T[x], 'cache-control': 'max-age=600' }; if (['.js', '.css', '.html'].includes(x)) { b = zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }); h['content-encoding'] = 'br' } r.writeHead(200, h).end(b)
}).listen(puerto, '127.0.0.1', () => ok(s)) })
if (process.argv[1]?.endsWith('sirve.mjs')) { await sirve(4170); console.log('http://127.0.0.1:4170/muestras/sol2/') }
