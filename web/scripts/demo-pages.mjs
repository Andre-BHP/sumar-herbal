// Demostración estática de la tienda para GitHub Pages: la misma app de web/ con el diseño «El patio»,
// sin servidor. Copia web/ a una carpeta aparte, cambia lo que necesita servidor por su versión de src/demo/
// y compila con `output: 'export'`. No toca web/ ni usa secretos: no hay .env, llaves ni pasarelas.
//
// Uso, desde web/:  node scripts/demo-pages.mjs [salida] [base]
//   salida: carpeta del sitio (por omisión ../sitio)    base: ruta base (por omisión /sumar-herbal)
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const WEB = path.resolve(import.meta.dirname, '..')
const SALIDA = path.resolve(WEB, process.argv[2] ?? '../sitio')
const BASE = process.argv[3] ?? '/sumar-herbal'
// DEMO_COPIA permite armar la copia fuera de carpetas sincronizadas (OneDrive) en local.
const COPIA = path.resolve(WEB, process.env.DEMO_COPIA ?? '../.demo-web')

const fuera = new Set(['node_modules', '.next', 'out', 'test-results', 'playwright-report', '.env', '.env.local'])
fs.rmSync(COPIA, { recursive: true, force: true })
fs.cpSync(WEB, COPIA, { recursive: true, filter: (f) => !fuera.has(path.basename(f)) })
fs.symlinkSync(path.join(WEB, 'node_modules'), path.join(COPIA, 'node_modules'), 'junction')

const en = (...p) => path.join(COPIA, ...p)
const quitar = (...p) => fs.rmSync(en(...p), { recursive: true, force: true })
const poner = (desde, ...a) => {
  fs.mkdirSync(path.dirname(en(...a)), { recursive: true })
  fs.copyFileSync(en(desde), en(...a))
}

// Fuera lo que necesita servidor: administración de Payload, rutas /api, panel de impresión y pruebas.
for (const d of ['(payload)', '(tienda)', '(panel)']) quitar('src', 'app', d)
quitar('src', 'app', '(frontend)', 'sitemap.ts')
quitar('src', 'app', 'robots.ts')
quitar('src', 'app', '(frontend)', 'pedido', '[folio]')
quitar('tests')
quitar('scripts')
// Letras que solo usan el panel y la impresión.
for (const f of fs.readdirSync(en('public', 'fuentes'))) if (/^(fraunces|geist|inter)/.test(f)) quitar('public', 'fuentes', f)
// Datos y API de la demostración en lugar de la base y del servidor.
poner('src/demo/catalogo.ts', 'src', 'servicios', 'catalogo.ts')
poner('src/demo/api.ts', 'src', 'tienda', 'api.ts')
poner('src/demo/paginas/pedido.tsx', 'src', 'app', '(frontend)', 'pedido', 'page.tsx')
poner('src/demo/paginas/checkout.tsx', 'src', 'app', '(frontend)', 'checkout', 'page.tsx')
poner('src/demo/paginas/panel.tsx', 'src', 'app', '(frontend)', 'panel', 'page.tsx')
// En la exportación estática solo existen las fichas que se generan al compilar.
const ficha = en('src', 'app', '(frontend)', 'producto', '[slug]', 'page.tsx')
fs.writeFileSync(ficha, fs.readFileSync(ficha, 'utf8').replace('export const dynamicParams = true', 'export const dynamicParams = false'))
// Las url() del CSS no llevan la base de la ruta solas.
const css = en('src', 'patio', 'patio.css')
fs.writeFileSync(css, fs.readFileSync(css, 'utf8').replaceAll('url(/fuentes/', `url(${BASE}/fuentes/`))
// Capturas del panel real, en WebP.
fs.mkdirSync(en('public', 'demo', 'panel'), { recursive: true })
const capturas = path.resolve(WEB, '../capturas/backend')
for (const f of fs.readdirSync(capturas).filter((f) => f.endsWith('-1440.png') && /panel|comprobante|etiqueta/.test(f))) {
  await sharp(path.join(capturas, f)).resize({ width: 1440, withoutEnlargement: true }).webp({ quality: 78 }).toFile(en('public', 'demo', 'panel', f.replace('-1440.png', '.webp')))
}

execSync('npx next build --webpack', {
  cwd: COPIA,
  stdio: 'inherit',
  env: { ...process.env, NEXT_PUBLIC_DEMO: '1', NEXT_PUBLIC_BASE_PATH: BASE, NODE_OPTIONS: '--no-deprecation --max-old-space-size=8000', PAYLOAD_SECRET: 'demo-sin-servidor', DATABASE_URI: 'postgres://demo@127.0.0.1:1/demo' },
})

fs.rmSync(SALIDA, { recursive: true, force: true })
fs.cpSync(en('out'), SALIDA, { recursive: true })
fs.writeFileSync(path.join(SALIDA, '.nojekyll'), '')
// Next 16 guarda los segmentos de precarga en carpetas (__next.X/__PAGE__.txt) pero el navegador los pide
// con puntos (__next.X.__PAGE__.txt); en un hosting estático serían 404. Se deja una copia con el nombre pedido.
const aplanar = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (!e.isDirectory()) continue
    if (e.name.startsWith('__next.')) {
      const copiar = (d, prefijo) => {
        for (const x of fs.readdirSync(d, { withFileTypes: true })) {
          const q = path.join(d, x.name)
          if (x.isDirectory()) copiar(q, `${prefijo}.${x.name}`)
          else fs.copyFileSync(q, path.join(dir, `${prefijo}.${x.name}`))
        }
      }
      copiar(p, e.name)
    } else aplanar(p)
  }
}
aplanar(SALIDA)
// Primero se pinta, luego se arranca React: los scripts de Next (async) se insertan después del primer cuadro.
// Con red rápida llegaban antes de pintar y retrasaban el primer pintado (y el LCP) unos cientos de ms.
// Se siguen precargando con <link rel=preload>; solo se pospone su ejecución.
const SCRIPT = /<script src="([^"]+)"(?: id="([^"]+)")? async=""><\/script>/g
const posponer = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) posponer(p)
    else if (e.name.endsWith('.html')) {
      const html = fs.readFileSync(p, 'utf8')
      const lista = [...html.matchAll(SCRIPT)].map((m) => [m[1], m[2] ?? ''])
      if (!lista.length) continue
      let primero = true
      const nuevo = html.replace(SCRIPT, () => {
        if (!primero) return ''
        primero = false
        return `<script>(function(){var s=${JSON.stringify(lista)},y=0;function go(){if(y)return;y=1;s.forEach(function(a){var e=document.createElement('script');e.src=a[0];e.async=true;if(a[1])e.id=a[1];document.head.appendChild(e)})}requestAnimationFrame(function(){setTimeout(go,0)});setTimeout(go,800)})()</script>`
      })
      fs.writeFileSync(p, nuevo)
    }
  }
}
posponer(SALIDA)
// GitHub Pages sirve 404.html para cualquier ruta que no existe.
if (fs.existsSync(path.join(SALIDA, '404', 'index.html'))) fs.copyFileSync(path.join(SALIDA, '404', 'index.html'), path.join(SALIDA, '404.html'))
console.log(`demo: sitio en ${SALIDA} con base ${BASE}`)
