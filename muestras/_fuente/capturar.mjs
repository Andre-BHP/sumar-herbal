// Capturas y revisión de las muestras con el Edge instalado. Uso: node capturar.mjs [a b c] [--borrador carpeta]
import { createRequire } from 'node:module'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
const aqui = dirname(fileURLToPath(import.meta.url))
const require = createRequire(join(aqui, '../../web/package.json'))
const { chromium } = require('@playwright/test')
const AxeBuilder = require('@axe-core/playwright').default
const args = process.argv.slice(2)
const bi = args.indexOf('--borrador')
const destino = bi >= 0 ? args[bi + 1] : join(aqui, '../capturas')
const dirs = args.filter((x, i) => /^[abc]$/.test(x) && i !== bi + 1)
const b = await chromium.launch({ channel: 'msedge' })
for (const d of dirs.length ? dirs : ['a', 'b', 'c']) {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1 })
    const p = await ctx.newPage()
    const err = []
    p.on('console', (m) => m.type() === 'error' && err.push(m.text()))
    p.on('pageerror', (e) => err.push(e.message))
    await p.goto(pathToFileURL(resolve(aqui, '..', `${d}.html`)).href)
    await p.evaluate(() => document.fonts.ready)
    await p.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0))))
    await p.waitForTimeout(400)
    const r = await p.evaluate(() => {
      const W = document.documentElement.clientWidth
      const rotas = [...document.images].filter((i) => !i.complete || !i.naturalWidth).length
      const fuera = [...document.querySelectorAll('h1,h2,h3,p,a,button,li,dt,dd,b,strong,span')].filter((e) => {
        const q = e.getBoundingClientRect(); return q.width && e.textContent.trim() && !e.closest('[data-recorte],svg') && (q.right > W + 1 || q.left < -1)
      }).map((e) => e.textContent.trim().slice(0, 30))
      return { scroll: document.documentElement.scrollWidth - W, rotas, fuera }
    })
    const nombre = w > 500 ? 'escritorio' : 'celular'
    if (w > 500) await p.screenshot({ path: join(destino, `${d}-portada-escritorio.png`) })
    else if (bi >= 0) await p.screenshot({ path: join(destino, `${d}-portada-celular.png`) })
    await p.screenshot({ path: join(destino, `${d}-completa-${nombre}.png`), fullPage: true })
    const ax = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    console.log(d, w, JSON.stringify(r), 'consola:', err.length ? err : 'ok', 'axe:', ax.violations.map((v) => `${v.id} ${v.nodes.slice(0, 3).map((n) => n.target + ' ' + (n.any[0]?.message || '').slice(0, 110))}`))
    await ctx.close()
  }
}
await b.close()
