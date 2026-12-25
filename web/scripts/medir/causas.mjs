// Qué traba la página con una tarjeta de video lenta: el mismo recorrido quitando una cosa a la vez (3D, vidrio, ruido).
// La tarjeta lenta es SwiftShader, el dibujado por software de Chromium: más lenta que casi cualquier teléfono. Sirve para comparar
// casos entre sí, no para decir cómo irá un teléfono. Con GRAFICA=normal usa la tarjeta de esta computadora.
// Uso: node scripts/medir/causas.mjs URL_BASE [casos=sin3d,sin3d+vidrio,sin3d+vidrio+ruido,todo,todo+vidrio] [paginas=,catalogo/,producto/antioxidante-13-1/]
// En cada caso, lo que va después de «+» se quita. CPU=1, TEMA=claro|oscuro, SEGUNDOS=6, GUARDADO='{"sumar-3d":"…"}' (localStorage).
import { chromium } from '@playwright/test'

const [base, casos = 'sin3d,sin3d+vidrio,sin3d+vidrio+ruido,todo,todo+vidrio', paginas = ',catalogo/,producto/antioxidante-13-1/'] = process.argv.slice(2)
const lenta = process.env.GRAFICA !== 'normal'
const QUITA = {
  vidrio: '*,*::before,*::after,::backdrop{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
  ruido: 'html,html.oscuro{--grano:linear-gradient(transparent,transparent)!important;--yeso:linear-gradient(transparent,transparent)!important;--mancha:linear-gradient(transparent,transparent)!important}',
}
for (const pagina of paginas.split(','))
  for (const caso of casos.split(',')) {
    if (pagina && caso.startsWith('todo')) continue
    const srv = await chromium.launchServer({ channel: 'msedge', headless: true, args: lenta ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] })
    const b = await chromium.connect(srv.wsEndpoint())
    const ctx = await b.newContext({ colorScheme: process.env.TEMA === 'oscuro' ? 'dark' : 'light', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    const css = caso.split('+').slice(1).map((k) => QUITA[k]).join('')
    await ctx.addInitScript(([css, sin, guardado]) => {
      if (sin) { delete window.WebGL2RenderingContext; delete window.Worker }
      for (const [k, v] of Object.entries(guardado)) localStorage.setItem(k, v)
      if (css) new MutationObserver((_, o) => { if (document.body) { o.disconnect(); const s = document.createElement('style'); s.textContent = css; document.documentElement.append(s) } }).observe(document, { childList: true, subtree: true })
    }, [css, caso.startsWith('sin3d'), JSON.parse(process.env.GUARDADO ?? '{}')])
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: +(process.env.CPU ?? 1) })
    await p.goto(base + pagina, { waitUntil: 'load' })
    let tres = '-'
    if (!pagina && !caso.startsWith('sin3d')) {
      await p.touchscreen.tap(195, 560)
      tres = await p.waitForFunction(() => document.documentElement.classList.contains('con3d') && Math.round(performance.now()), null, { timeout: 60000 }).then((h) => h.jsonValue(), () => 'no entró')
    }
    await p.waitForTimeout(3000)
    const r = await p.evaluate(async (dura) => {
      const H = document.documentElement.scrollHeight - innerHeight, l = []
      await new Promise((k) => {
        let t0 = performance.now(), u = t0
        const q = (t) => { l.push(t - u); u = t; const a = (t - t0) / dura; scrollTo({ top: H * Math.min(a, 1), behavior: 'instant' }); a < 1 ? requestAnimationFrame(q) : k() }
        requestAnimationFrame(q)
      })
      l.sort((x, y) => x - y)
      return { fps: Math.round((l.length * 1000) / l.reduce((a, x) => a + x, 0)), p95: Math.round(l[Math.floor(l.length * 0.95)]), peor: Math.round(l.at(-1)), pausas: l.filter((x) => x > 200).length, con3d: document.documentElement.classList.contains('con3d') }
    }, +(process.env.SEGUNDOS ?? 6) * 1000)
    console.log(`${lenta ? 'por software' : 'normal'} /${pagina.padEnd(9).slice(0, 9)} ${caso.padEnd(20)} ${String(r.fps).padStart(3)} cuadros/s, p95 ${r.p95} ms, peor ${r.peor} ms, ${r.pausas} de más de 200, 3D a los ${tres}${r.con3d ? '' : ' (termina en imágenes)'}`)
    srv.kill()
  }
process.exit(0)
