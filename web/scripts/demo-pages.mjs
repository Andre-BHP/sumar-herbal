// Demostración estática de la tienda para GitHub Pages: la misma app de web/ con el diseño «El patio»,
// sin servidor. Copia web/ a una carpeta aparte, cambia lo que necesita servidor por su versión de src/demo/
// y compila con `output: 'export'`. No toca web/ ni usa secretos: no hay .env, llaves ni pasarelas.
//
// Uso, desde web/:  node scripts/demo-pages.mjs [salida] [base]
// /panel/ es el panel real con datos inventados (src/demo/panel): no pide cuenta, no guarda y no usa red.
//   salida: carpeta del sitio (por omisión ../sitio)    base: ruta base (por omisión /sumar-herbal)
import { execSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { adelanta } from '../src/patio/adelanta.js'
import { calienta } from '../src/patio/calienta.js'
import { apunta, modo } from '../src/patio/modo.js'
import { version3d } from '../version3d.mjs'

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
for (const d of ['(payload)', '(tienda)', '(panel)/panel']) quitar('src', 'app', d)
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
poner('src/demo/panel/layout.tsx', 'src', 'app', '(panel)', 'panel', 'layout.tsx')
poner('src/demo/panel/page.tsx', 'src', 'app', '(panel)', 'panel', '[[...ruta]]', 'page.tsx')
poner('src/demo/panel/api.ts', 'src', 'panel', 'api.ts')
poner('src/demo/panel/foto.ts', 'src', 'panel', 'cliente', 'foto.ts')
// En la exportación estática solo existen las fichas que se generan al compilar.
const ficha = en('src', 'app', '(frontend)', 'producto', '[slug]', 'page.tsx')
fs.writeFileSync(ficha, fs.readFileSync(ficha, 'utf8').replace('export const dynamicParams = true', 'export const dynamicParams = false'))
// Las url() del CSS no llevan la base de la ruta solas.
for (const css of [en('src', 'sol', 'sol.css'), en('src', 'sol', 'catalogo.css'), en('src', 'sol', 'producto.css'), en('src', 'sol', 'pedido.css'), en('src', 'sol', 'hoja.css'), en('src', 'sol', 'estados.css'), en('src', 'patio', 'patio.css'), en('src', 'panel', 'panel.css'), en('src', 'panel', 'impresion', 'impresion.module.css')])
  fs.writeFileSync(css, fs.readFileSync(css, 'utf8').replace(/url\((['"]?)\/(fuentes|img)\//g, `url($1${BASE}/$2/`))
// Las fotos del panel son las mismas que carga la base (4:5, con aire alrededor); las de la portada van recortadas al ras.
const FOTOS = path.resolve(WEB, '../legado/frontend/public/img/productos')
fs.mkdirSync(en('public', 'demo', 'panel'), { recursive: true })
for (const f of fs.readdirSync(FOTOS)) if (f.endsWith('-720.webp')) fs.copyFileSync(path.join(FOTOS, f), en('public', 'demo', 'panel', f.replace('-720', '')))

execSync('npx next build --webpack', {
  cwd: COPIA,
  stdio: 'inherit',
  env: { ...process.env, NEXT_PUBLIC_DEMO: '1', NEXT_PUBLIC_DEMO_AHORA: new Date().toISOString(), NEXT_PUBLIC_URL_SITIO: process.env.DEMO_URL ?? 'https://andre-bhp.github.io' + BASE, NEXT_PUBLIC_BASE_PATH: BASE, NODE_OPTIONS: '--no-deprecation --max-old-space-size=8000', PAYLOAD_SECRET: 'demo-sin-servidor', DATABASE_URI: 'postgres://demo@127.0.0.1:1/demo' },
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
// Arranque de React en la demostración estática.
// - Portada: la página llega completa en HTML y CSS y se ve igual; React (y con él el 3D, la bolsa y el tema) se
//   ejecuta hasta la primera señal de la persona (mover, tocar, teclear, desplazar o enfocar). Los datos de React
//   (__next_f) salen del HTML a un archivo aparte que se pide en ese momento. Un clic en un botón antes de que
//   React esté listo se guarda y se repite al terminar (evento «sumar:listo», lo lanza Patio.tsx).
// - Demás páginas: los datos también salen del HTML (traían otra copia del CSS: el catálogo baja de 204 a 109 KB) y todo se pide
//   cuando ya se vio el primer contenido, para no quitarles la conexión a las letras y las fotos. Un toque lo adelanta. Si los
//   datos no llegan, la página se queda como HTML: se lee y sus enlaces funcionan.
// En los dos casos los scripts se siguen precargando con <link rel=preload>; solo se pospone su ejecución.
const SCRIPT = /<script src="([^"]+)"(?: id="([^"]+)")? async=""><\/script>/g
const VUELO = /<script>(?:\(self\.__next_f=self\.__next_f\|\|\[\]\)\.push\(\[0\]\)|self\.__next_f\.push\((?:[^<]|<(?!\/script>))*?\))<\/script>/g
const inserta = 'function pon(l,f){l.forEach(function(a){var e=document.createElement("script");e.src=a[0];e.async=true;if(a[1])e.id=a[1];if(f)e.onload=e.onerror=f;document.head.appendChild(e)})}'
// `alFinal`: la portada son enlaces y pigmento; su código espera a que lleguen y se pinten las imágenes, que es lo que se ve. Un toque lo adelanta.
const cargadorPagina = (lista, vuelo, alFinal) =>
  `<script>(function(){var s=${JSON.stringify(lista)},v=${JSON.stringify(vuelo)},y=0,E=["pointerdown","touchstart","keydown","focusin"];${inserta}` +
  `function go(){if(y)return;y=1;E.forEach(function(t){removeEventListener(t,go,true)});s.forEach(function(a){var l=document.createElement("link");l.rel="preload";l.as="script";l.href=a[0];document.head.appendChild(l)});pon([[v]],function(e){e.type==="load"&&pon(s)})}` +
  `E.forEach(function(t){addEventListener(t,go,{capture:true,passive:true})});${alFinal ? 'addEventListener("load",function(){setTimeout(go,400)});' : `try{new PerformanceObserver(function(l){l.getEntriesByName("first-contentful-paint").length&&setTimeout(go,0)}).observe({type:"paint",buffered:true})}catch(e){requestAnimationFrame(function(){setTimeout(go,0)})}`}setTimeout(go,${alFinal ? 6000 : 3000})})()</script>`
// El 3D empieza a bajar y a armarse en su propio hilo al terminar de cargar la página, sin React (src/patio/adelanta.js).
const TROZOS = path.join(SALIDA, '_next', 'static', 'chunks')
const obrero = fs.readdirSync(TROZOS, { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => f.endsWith('.js') && fs.readFileSync(path.join(TROZOS, f), 'utf8').includes('patio:worker'))
if (obrero.length > 1) throw new Error('Hay más de un worker del patio: ' + obrero.join(', '))
// El patio 3D está guardado: si la portada no lo lleva, arranca igual que las demás páginas.
const CON_PATIO = obrero.length === 1
const abre3D = (html) => `${modo};${apunta};${adelanta};function abre3d(s){adelanta(${JSON.stringify(`${BASE}/_next/static/chunks/${obrero[0]}`)},location.origin+${JSON.stringify(BASE)},${JSON.stringify([...html.matchAll(/class="nicho" data-slug="([^"]+)"/g)].map((m) => m[1]))},s,${JSON.stringify(version3d(WEB))})}`
// En la portada React arranca a medio desplazamiento: ejecutarlo todo junto la detenía 0.25 a 0.4 s con CPU 4x. Va por partes,
// con un cuadro entre una y otra: primero bajan y se registran los archivos, luego react-dom (se pide a webpack por su
// número de módulo) y al final main-app, que es quien arranca la página. Si algo de eso falla, main-app lo hace todo.
const esEntrada = (a) => /\/main-app-[^/]+\.js$/.test(a[0])
const reactDom = (lista) => {
  for (const [src] of lista) {
    const js = fs.readFileSync(path.join(SALIDA, decodeURIComponent(src.slice(BASE.length))), 'utf8')
    const m = js.includes('rendererPackageName:"react-dom"') && js.match(/\.push\(\[\[\d+\],\{(\d+):/)
    if (m) return m[1]
  }
  throw new Error('No se encontró react-dom entre los archivos de arranque')
}
const porPartes = (lista) => {
  if (lista.filter(esEntrada).length !== 1) throw new Error('No se encontró main-app entre los archivos de arranque')
  return `function arranca(){var a=s.filter(function(x){return/\\/main-app-/.test(x[0])}),b=s.filter(function(x){return a.indexOf(x)<0}),n=b.length;pon(b,function(){--n||setTimeout(function(){try{(self.webpackChunk_N_E=self.webpackChunk_N_E||[]).push([["sumar"],{},function(r){r(${reactDom(lista)})}])}catch(e){}setTimeout(function(){pon(a)},20)},20)})}`
}
const cargadorPortada = (lista, vuelo, html) =>
  `<script>(function(){var s=${JSON.stringify(lista)},v=${JSON.stringify(vuelo)},y=0,q=[],R=document.documentElement,E=["pointerdown","pointermove","touchstart","keydown","wheel","scroll","focusin"];${inserta}${porPartes(lista)}` +
  `function suelta(){document.removeEventListener("click",atrapa,true)}` +
  `function atrapa(e){var b=e.target&&e.target.closest&&e.target.closest("button:not([popovertarget])");if(!b)return;e.preventDefault();e.stopPropagation();q.push(b);go()}` +
  `function img(){document.querySelectorAll("img[data-src]").forEach(function(i){if(i.dataset.srcset)i.srcset=i.dataset.srcset;i.src=i.dataset.src;i.removeAttribute("data-src");i.removeAttribute("data-srcset")})}${abre3D(html)};addEventListener("load",function(){if(/[?&]medir=1/.test(location.search))return go();setTimeout(function(){abre3d(0)},0);(window.requestIdleCallback||setTimeout)(function(){img();setTimeout(function k(){var a=window.__adelanto;y||(a&&!a.mal&&!a.listo?setTimeout(k,300):setTimeout(function(){y||calienta()},a?250:0))},100)},{timeout:1500})});${calienta};function go(){if(y)return;y=1;window.__senal=1;abre3d(1);if(window.__caliente)window.__caliente.remove();img();E.forEach(function(t){removeEventListener(t,go,true)});var f=document.createElement("script");f.src=v;f.onload=f.onerror=arranca;document.head.appendChild(f);setTimeout(suelta,8000)}` +
  `E.forEach(function(t){addEventListener(t,go,{capture:true,passive:true})});document.addEventListener("click",atrapa,true);` +
  `addEventListener("sumar:listo",function(){suelta();requestAnimationFrame(function(){q.splice(0).forEach(function(b){b.click()})})})})()</script>`
const posponer = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) posponer(p)
    else if (e.name.endsWith('.html')) {
      let html = fs.readFileSync(p, 'utf8').replaceAll(BASE + BASE + '/', BASE + '/')
      const lista = [...html.matchAll(SCRIPT)].map((m) => [m[1], m[2] ?? ''])
      if (!lista.length) continue
      const portada = CON_PATIO && p === path.join(SALIDA, 'index.html')
      const trozos = [...html.matchAll(VUELO)].map((m) => m[0].slice(8, -9))
      const codigo = trozos.join(';\n')
      const nombre = `${portada ? 'portada' : 'pagina'}-${crypto.createHash('sha1').update(codigo).digest('hex').slice(0, 10)}.js`
      fs.writeFileSync(path.join(SALIDA, '_next', 'static', nombre), codigo)
      html = html.replace(VUELO, '')
      let cargador = cargadorPagina(lista, `${BASE}/_next/static/${nombre}`, p === path.join(SALIDA, 'index.html'))
      if (portada) {
        // Retratos que React manda precargar pero no están en la primera pantalla (van dentro de <template> o con
        // loading=lazy): compiten con las letras y la foto del patio. Se quitan solo de la portada.
        html = html.replace(/<link rel="preload"(?: as="image")? href="[^"]*\/img\/patio\/(?!quieta|logo)[^"]+(?<!-mini)\.webp"(?: as="image")?\/>/g, '')
        // Imágenes diferidas (loading=lazy) fuera de <template>: las que caen cerca de la primera pantalla se pedían
        // junto con las letras y la foto del patio. Se piden al cargar la página (en reposo) o con la primera señal.
        html = html.replace(/(<template[\s\S]*?<\/template>)|<img\b[^>]*\bloading="lazy"[^>]*>/g, (m, tpl) =>
          tpl ? tpl : m.replace(/ (src|srcset)="/g, ' data-$1="'),
        )
        cargador = cargadorPortada(lista, `${BASE}/_next/static/${nombre}`, html)
        console.log(`demo: portada sin React hasta la primera señal (${trozos.length} trozos de datos, ${Math.round(codigo.length / 1024)} KB fuera del HTML)`)
      }
      let primero = true
      html = html.replace(SCRIPT, () => {
        if (!primero) return ''
        primero = false
        return cargador
      })
      fs.writeFileSync(p, html)
    }
  }
}
posponer(SALIDA)
// Chrome y Edge compilan estos archivos completos en otro hilo mientras bajan; sin la marca, React se compilaba en el
// hilo de la página al ejecutarse (0.3 s con CPU 4x). Los demás navegadores la ignoran. Solo lo que usa la tienda al
// arrancar: con todo marcado se gastaría memoria de más.
const arranque = new Set([...fs.readFileSync(path.join(SALIDA, 'index.html'), 'utf8').matchAll(/_next\/static\/chunks\/[^"\\]+\.js/g)].map((m) => decodeURIComponent(m[0])))
for (const f of arranque) {
  const p = path.join(SALIDA, f)
  if (fs.existsSync(p) && !/polyfill/.test(f)) fs.writeFileSync(p, '//# allFunctionsCalledOnLoad\n' + fs.readFileSync(p, 'utf8'))
}
console.log(`demo: ${arranque.size} archivos de arranque se compilan en otro hilo`)
// GitHub Pages sirve 404.html para cualquier ruta que no existe.
if (fs.existsSync(path.join(SALIDA, '404', 'index.html'))) fs.copyFileSync(path.join(SALIDA, '404', 'index.html'), path.join(SALIDA, '404.html'))
console.log(`demo: sitio en ${SALIDA} con base ${BASE}`)
