// Qué parte del diseño cuesta más dibujar con una tarjeta de video lenta (dibujado por software), sin 3D: el mismo recorrido
// apagando una regla de CSS a la vez, por zona. Compara casos entre sí; no dice cómo irá un teléfono.
// BASE_CSS: reglas que se apagan en todos los casos. Uso: node scripts/medir/quita.mjs URL [veces=2] [zona=patios|catalogo|todo] [casos=…]
import fs from 'node:fs'
import { chromium } from '@playwright/test'

const [url, veces = '2', zona = 'patios', solo = ''] = process.argv.slice(2)
const nada = 'linear-gradient(transparent,transparent)'
const CASOS = {
  igual: '',
  vidrio: '*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
  grano: `html,html.oscuro{--grano:${nada}!important}`,
  yeso: `html,html.oscuro{--yeso:${nada}!important;--mancha:${nada}!important}`,
  sombras: '*,*::before,*::after{box-shadow:none!important}',
  filtros: '*,*::before,*::after{filter:none!important}',
  follaje: '.azulejos::after,.pie-pagina>.follaje{display:none!important}',
  relieve: '.relieve{display:none!important}',
  fundido: '.escena img{transition:none!important}',
  fotos: '.escena img{display:none!important}',
  rotulo: '.rotulo,.titular{transition:none!important}',
  letrero: '.rotulo{display:none!important}',
  texturas: `html,html.oscuro{--grano:${nada}!important;--yeso:${nada}!important;--mancha:${nada}!important}`,
  sombraFrasco: '.vitrina .sombra{display:none!important}',
  frascos: '.frascos img{filter:none!important}',
  imagenes: '.azulejos img{display:none!important}',
  lisos: '.vitrina,.cab-linea,.estante{background:#a33!important}',
  estLiso: '.estante{background:color-mix(in srgb,var(--muro) 17%,var(--papel))!important}',
  estSol: '.estante{background:var(--sol),color-mix(in srgb,var(--muro) 17%,var(--papel))!important}',
  estCuadro: '.estante{border-radius:0!important}',
  estSombra: '.estante{box-shadow:none!important}',
  cabLisa: '.cab-linea{background:#a33!important}',
  vitLisa: '.vitrina{background:#a33!important}',
  hechas: process.env.TEXTURAS ? `html,html.oscuro{${['grano', 'yeso', 'mancha'].map((n) => `--${n}:url(data:image/webp;base64,${fs.readFileSync(`${process.env.TEXTURAS}/${n}-q40.webp`, 'base64')})!important`).join(';')}}.estante,.cab-linea,.vitrina,.azulejos{background-size:300px 300px,300px 300px,auto,auto,auto!important}` : '',
  planos: '.estante{background:color-mix(in srgb,var(--muro) 17%,var(--papel))!important}.cab-linea{background:var(--muro)!important}.vitrina{background:var(--muro)!important}',
  pisos: '.estante{background:color-mix(in srgb,var(--muro) 17%,var(--papel))!important}.cab-linea{background:linear-gradient(to top,color-mix(in srgb,var(--fondo) 82%,#000) 0 16%,transparent 16%),var(--muro)!important}.vitrina{background:linear-gradient(to top,color-mix(in srgb,var(--fondo) 80%,#000) 0 14%,transparent 14%),var(--muro)!important}',
  luz: '.estante{background:color-mix(in srgb,var(--muro) 17%,var(--papel))!important}.cab-linea{background:linear-gradient(to top,color-mix(in srgb,var(--fondo) 82%,#000) 0 16%,transparent 16%),linear-gradient(160deg,color-mix(in srgb,var(--muro) 86%,#fff),var(--muro) 45%,var(--fondo))!important}.vitrina{background:linear-gradient(to top,color-mix(in srgb,var(--fondo) 80%,#000) 0 14%,transparent 14%),linear-gradient(160deg,color-mix(in srgb,var(--muro) 84%,#fff),var(--muro) 50%,var(--fondo))!important}',
  luzSec: '.estante{background:color-mix(in srgb,var(--muro) 17%,var(--papel))!important}.cab-linea{background:linear-gradient(to top,color-mix(in srgb,var(--fondo) 82%,#000) 0 16%,transparent 16%),linear-gradient(160deg,color-mix(in srgb,var(--muro) 86%,#fff),var(--muro) 45%,var(--fondo))!important}.vitrina{background:linear-gradient(to top,color-mix(in srgb,var(--fondo) 80%,#000) 0 14%,transparent 14%),linear-gradient(160deg,color-mix(in srgb,var(--muro) 84%,#fff),var(--muro) 50%,var(--fondo))!important}.azulejos,.pie-pagina{background-image:none!important}',
  piezas: '.pieza{visibility:hidden!important}',
  estantes: '.estante{visibility:hidden!important}.estante *{visibility:hidden!important}',
  todo: `*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:none!important;filter:none!important}html,html.oscuro{--grano:${nada}!important;--yeso:${nada}!important;--mancha:${nada}!important}.azulejos::after,.pie-pagina>.follaje,.relieve{display:none!important}`,
}
const sumas = {}
for (let v = 0; v < +veces; v++)
  for (const [caso, css] of Object.entries(CASOS).filter(([k]) => !solo || solo.split(',').includes(k))) {
    const srv = await chromium.launchServer({ channel: 'msedge', headless: true, args: process.env.GRAFICA === 'normal' ? [] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
    const b = await chromium.connect(srv.wsEndpoint()), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: process.env.TEMA === 'oscuro' ? 'dark' : 'light' }), p = await ctx.newPage()
    await p.addInitScript(() => { delete window.WebGL2RenderingContext; delete window.Worker })
    await p.goto(url, { waitUntil: 'load' })
    await p.addStyleTag({ content: (process.env.BASE_CSS ?? '') + css + ' ' })
    await p.touchscreen.tap(195, 300)
    await p.waitForTimeout(3500)
    const r = await p.evaluate(async (zona) => {
      const t = document.querySelector('#todos')?.offsetTop ?? 0, fin = document.documentElement.scrollHeight - innerHeight
      const [de, a] = zona === 'patios' ? [0, t - innerHeight] : zona === 'catalogo' ? [t, fin] : [0, fin], l = []
      scrollTo({ top: de, behavior: 'instant' })
      await new Promise((k) => setTimeout(k, 1200))
      await new Promise((k) => { let t0 = performance.now(), u = t0; const q = (t) => { l.push(t - u); u = t; const x = Math.min(1, (t - t0) / 5000); scrollTo({ top: de + (a - de) * x, behavior: 'instant' }); x < 1 ? requestAnimationFrame(q) : k() }; requestAnimationFrame(q) })
      l.sort((a, b) => a - b)
      return [(l.length * 1000) / l.reduce((a, b) => a + b, 0), l[Math.floor(l.length * 0.95)], l.at(-1)]
    }, zona)
    ;(sumas[caso] ??= []).push(r)
    srv.kill()
  }
const med = (l) => [...l].sort((a, b) => a - b)[l.length >> 1]
for (const [k, l] of Object.entries(sumas)) console.log(zona.padEnd(9), k.padEnd(9), `${l.map((x) => Math.round(x[0])).join('/')} cuadros/s, p95 ${Math.round(med(l.map((x) => x[1])))} ms, peor ${Math.round(med(l.map((x) => x[2])))} ms`)
process.exit(0)
