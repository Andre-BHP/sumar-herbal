// Genera sitemap.xml después de compilar, con las rutas prerenderizadas.
// Uso: node e2e/sitemap.mjs https://sumarherbal.mx dist/sumar-web/browser
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [sitio, raiz] = process.argv.slice(2);
const excluir = /^\/(checkout|cuenta|admin|pedido|rastrear)/;
const rutas = [];
(function recorrer(dir, ruta) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) recorrer(p, `${ruta}/${n}`);
    else if (n === 'index.html') rutas.push(ruta || '/');
  }
})(raiz, '');
const hoy = new Date().toISOString().slice(0, 10);
const urls = rutas.filter((r) => !excluir.test(r)).sort()
  .map((r) => `  <url><loc>${sitio}${r === '/' ? '/' : r}</loc><lastmod>${hoy}</lastmod></url>`).join('\n');
writeFileSync(join(raiz, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
console.log(`sitemap.xml con ${rutas.length} rutas`);
