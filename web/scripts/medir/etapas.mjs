// Cuánto tarda el 3D en verse en un celular, por etapa, desde que se abre la página (con3d).
// Casos: quieto (sin tocar nada), toque (toca al cargar), desplaza (sin parar desde el inicio), lento (4G y CPU 4x), segunda
// (con caché). Con «-toque» al final (lento-toque, segunda-toque) toca al cargar: así se compara con versiones que esperan la señal.
// Chrome no frena los workers con «CPU 4x»: en un teléfono las etapas del worker tardan más. Uso:
//   node scripts/medir/etapas.mjs URL [veces=3] [casos=quieto,desplaza,lento,segunda]    DETALLE=1 lista cada marca
import { chromium } from '@playwright/test'

const [url, veces = '3', cuales = 'quieto,desplaza,lento,segunda'] = process.argv.slice(2)
const mediana = (l) => [...l].sort((a, b) => a - b)[l.length >> 1]
for (const caso of cuales.split(',')) {
  const tot = [], etapas = {}
  let nota = ''
  for (let n = 0; n < +veces; n++) {
    const srv = await chromium.launchServer({ channel: 'msedge', headless: true, args: ['--ignore-gpu-blocklist'] }), b = await chromium.connect(srv.wsEndpoint())
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p)
    p.on('pageerror', (e) => (nota += ' ' + e.message.slice(0, 80)))
    const mira = async (abre) => {
      await abre()
      if (/toque/.test(caso)) await p.touchscreen.tap(195, 700)
      if (/desplaza/.test(caso))
        await p.evaluate(() => {
          let t0 = 0
          const f = (t) => { t0 ||= t; const H = document.documentElement.scrollHeight - innerHeight, a = ((t - t0) / 9000) % 2; scrollTo({ top: H * 0.7 * (a < 1 ? a : 2 - a), behavior: 'instant' }); document.documentElement.classList.contains('con3d') || requestAnimationFrame(f) }
          requestAnimationFrame(f)
        })
      return p.waitForFunction(() => document.documentElement.classList.contains('con3d') && Math.round(performance.now()), null, { timeout: /^(quieto)$/.test(caso) ? 15000 : 40000 }).then((h) => h.jsonValue(), () => null)
    }
    if (/lento/.test(caso)) {
      await cdp.send('Network.enable')
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 9e6 / 8, uploadThroughput: 3e6 / 8 })
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    }
    let t = await mira(() => p.goto(url, { waitUntil: /desplaza/.test(caso) ? 'domcontentloaded' : 'load' }))
    if (/segunda/.test(caso)) {
      await p.waitForTimeout(1500)
      t = await mira(() => p.reload({ waitUntil: 'load' }))
    }
    if (t == null) { nota += ' no aparece'; srv.kill(); continue }
    tot.push(t)
    const origen = await p.evaluate(() => performance.timeOrigin)
    const lee = () => [...performance.getEntriesByType('mark').map((m) => [m.name, performance.timeOrigin + m.startTime]), ...performance.getEntriesByType('resource').filter((r) => /fuentes|patio\.worker|\.js|escena/.test(r.name)).map((r) => ['baja ' + r.name.split('/').pop().slice(0, 28), performance.timeOrigin + r.responseEnd])]
    const m = [...(await p.evaluate(lee)).filter((x) => /patio|sumar/.test(x[0]))]
    for (const w of p.workers()) m.push(...(await w.evaluate(lee).catch(() => [])))
    if (process.env.DETALLE) console.log(' ', m.map(([k, v]) => [k, Math.round(v - origen)]).sort((a, z) => a[1] - z[1]).map((x) => x.join(' ')).join(' | '))
    for (const [k, v] of m) if (/^patio|worker|fuentes|var/.test(k)) (etapas[k.replace('patio:', '')] ??= []).push(Math.round(v - origen))
    srv.kill()
  }
  const orden = Object.entries(etapas).map(([k, v]) => [k, mediana(v)]).sort((a, z) => a[1] - z[1])
  console.log(`${caso}: 3D a los ${tot.length ? mediana(tot) : 'nunca'} ms [${tot.join(', ')}]${nota}\n   ${orden.map((x) => x.join(' ')).join(' | ')}`)
}
process.exit(0)
