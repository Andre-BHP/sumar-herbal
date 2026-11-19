// Servidor estático local con la misma regla que Cloudflare Pages (_redirects):
// archivo exacto, luego carpeta/index.html y, para rutas del cliente, index.csr.html.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

const raiz = normalize(process.argv[2] ?? 'dist/sumar-web/browser');
const puerto = Number(process.argv[3] ?? 4200);
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain' };

async function existe(r) { try { return (await stat(r)).isFile(); } catch { return false; } }

createServer(async (req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const seguro = normalize(join(raiz, ruta));
  if (!seguro.startsWith(raiz)) { res.writeHead(403).end(); return; }
  let archivo = null;
  for (const c of [seguro, join(seguro, 'index.html')]) if (await existe(c)) { archivo = c; break; }
  let codigo = 200;
  if (!archivo) { archivo = join(raiz, 'index.csr.html'); codigo = extname(ruta) ? 404 : 200; }
  const tipo = tipos[extname(archivo)] ?? 'application/octet-stream';
  let cuerpo = await readFile(archivo);
  const enc = {};
  // Como Cloudflare: brotli para texto si el navegador lo acepta.
  if (/text|javascript|json|xml|svg|manifest/.test(tipo) && (req.headers['accept-encoding'] ?? '').split(',').map((x) => x.trim()).includes('br') && /./.test(req.headers['accept-encoding'] ?? '')) {
    cuerpo = brotliCompressSync(cuerpo, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } });
    enc['Content-Encoding'] = 'br';
  }
  res.writeHead(codigo, { 'Content-Type': tipo, 'Cache-Control': 'no-cache', ...enc });
  res.end(cuerpo);
}).listen(puerto, '127.0.0.1', () => console.log(`Sirviendo ${raiz} en http://localhost:${puerto}`));
