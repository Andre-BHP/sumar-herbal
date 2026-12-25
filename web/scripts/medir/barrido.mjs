// Recorre toda la portada de arriba a abajo en 6 s, con carga nueva cada vez, y dice las pausas mayores entre cuadros,
// a qué altura pasan y qué las ocupa. El 3D se pide con el mismo desplazamiento: es el caso más difícil.
// Con SUAVE=1 desplaza con scrollTo(x, y): la página tiene scroll-behavior: smooth y así casi no avanza.
// ESPERA=ms entre la carga y el desplazamiento (4000). [listo] también acepta «quieto» (solo dice cuánto tarda el 3D sin
// desplazar) y «medias» (desplaza cuando el 3D va a medio armar).
// Uso: node scripts/medir/barrido.mjs URL [veces=3] [casos=pc-dia,pc-noche,cel-dia,cel-noche] [listo: espera antes al 3D]
import os from 'node:os'
import { chromium } from '@playwright/test'

const [url, veces = '3', casos = 'pc-dia,pc-noche,cel-dia,cel-noche', listo] = process.argv.slice(2)
// Qué tan ocupada está la computadora: antes de abrir el navegador (lo ajeno) y durante el recorrido (todo).
const reloj = () => os.cpus().reduce((s, { times: t }) => [s[0] + t.idle, s[1] + t.idle + t.user + t.sys + t.nice + t.irq], [0, 0])
const ocupada = (a, z = reloj()) => Math.round(100 - (100 * (z[0] - a[0])) / (z[1] - a[1]))
for (const caso of casos.split(','))
  for (let n = 0; n < +veces; n++) {
    const c0 = reloj()
    await new Promise((k) => setTimeout(k, 1500))
    const antes = ocupada(c0)
    const srv = await chromium.launchServer({ channel: 'msedge', headless: !process.env.VENTANA })
    const b = await chromium.connect(srv.wsEndpoint())
    const cel = caso.startsWith('cel')
    const ctx = await b.newContext({ colorScheme: caso.endsWith('noche') ? 'dark' : 'light', viewport: cel ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: cel ? 2 : 1, isMobile: cel, hasTouch: cel })
    const p = await ctx.newPage()
    const errores = []
    p.on('crash', () => errores.push('CAÍDA'))
    p.on('pageerror', (e) => errores.push(e.message))
    p.on('console', (m) => (m.type() === 'error' || /3D/.test(m.text())) && errores.push(m.text()))
    const cdp = await ctx.newCDPSession(p)
    if (cel) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await p.goto(url, { waitUntil: 'load' })
    await p.waitForTimeout(+(process.env.ESPERA ?? 4000))
    if (listo === 'quieto' || listo === 'medias') {
      const t0 = await p.evaluate(() => performance.now())
      if (cel) await p.touchscreen.tap(195, 560)
      else await p.mouse.move(20, 300)
      if (listo === 'quieto') {
        const t = await p.waitForFunction(() => document.documentElement.classList.contains('con3d') && performance.now(), null, { timeout: 60000 }).then((h) => h.jsonValue())
        console.log(`${caso} #${n + 1}: el 3D aparece a los ${Math.round(t - t0)} ms ${errores.join(' | ').slice(0, 200)}`)
        srv.kill()
        continue
      }
      await p.waitForTimeout(3000)
    } else if (listo) {
      await p.mouse.move(20, 300)
      await p.mouse.wheel(0, 1)
      await p.waitForFunction(() => window.patio, null, { timeout: 60000 })
      await p.waitForTimeout(4000)
    }
    const c1 = reloj()
    const r = await p.evaluate(async (behavior) => {
      const largos = [], raiz = document.documentElement
      new PerformanceObserver((l) => largos.push(...l.getEntries())).observe({ type: 'long-animation-frame', buffered: false })
      const H = document.documentElement.scrollHeight - innerHeight, saltos = []
      let c = 0, t0 = performance.now(), ult = t0, con3d = 0
      await new Promise((k) => {
        const q = (t) => {
          c++
          saltos.push([t - ult, ult - t0, scrollY])
          ult = t
          if (!con3d && raiz.classList.contains('con3d')) con3d = t - t0
          const a = (t - t0) / 6000
          scrollTo({ top: H * Math.min(a, 1), behavior })
          a < 1 ? requestAnimationFrame(q) : k()
        }
        requestAnimationFrame(q)
      })
      await new Promise((k) => setTimeout(k, 300))
      const alto = document.querySelector('.paso').offsetHeight
      const peores = saltos.sort((x, y) => y[0] - x[0]).slice(0, 4).filter((x) => x[0] > 90)
      return {
        t0, llega: Math.round((scrollY / H) * 100), pausas: saltos.filter((x) => x[0] > 200).length, cuadros: Math.round(c / 6), con3d: Math.round(con3d), peor: Math.round(saltos[0][0]),
        peores: peores.map(([d, t, y]) => {
          const f = largos.filter((e) => e.startTime - t0 < t + d && e.startTime + e.duration - t0 > t)
          return `${Math.round(d)} ms a los ${Math.round(t)} (patio ${(y / alto).toFixed(1)})` + f.map((e) => ` [${Math.round(e.duration)}: estilo y pintura ${Math.round(e.startTime + e.duration - (e.styleAndLayoutStart || e.startTime + e.duration))}` + [...e.scripts].sort((x, y) => y.duration - x.duration).slice(0, 2).map((s) => `; ${Math.round(s.duration)} ${s.invoker?.slice(-50)} ${s.sourceFunctionName} ${s.sourceURL.split('/').pop()}`).join('') + ']').join('')
        }),
      }
    }, process.env.SUAVE ? 'auto' : 'instant')
    const durante = ocupada(c1)
    if (!r.con3d) r.con3d = await p.waitForFunction((t0) => document.documentElement.classList.contains('con3d') && performance.now() - t0, r.t0, { timeout: 30000 }).then((h) => h.jsonValue()).then(Math.round, () => 0)
    console.log(`${caso} #${n + 1}: llega al ${r.llega} %, peor ${r.peor} ms, ${r.pausas} de más de 200, ${r.cuadros} cuadros, 3D a los ${r.con3d || 'nunca'}, equipo ocupado ${antes} % antes y ${durante} % durante ${errores.length ? JSON.stringify([...new Set(errores)]).slice(0, 300) : ''}`)
    r.peores.forEach((x) => console.log('   ' + x))
    srv.kill()
  }
process.exit(0)
