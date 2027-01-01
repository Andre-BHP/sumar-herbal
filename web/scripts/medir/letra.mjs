// Contraste de cada texto contra lo que de verdad tiene detrás (láminas incluidas): toma la página con la letra invisible.
// node scripts/medir/letra.mjs URL_BASE ruta[,ruta] ancho[,ancho] [claro|oscuro|ambos]
import { chromium } from '@playwright/test'
const [base, rutas, anchos = '390,1440', temas = 'ambos'] = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge' })
let malos = 0
for (const ruta of rutas.split(',')) for (const w of anchos.split(',').map(Number)) for (const tema of temas === 'ambos' ? ['claro', 'oscuro'] : [temas]) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' })
  const p = await c.newPage()
  await p.addInitScript((t) => localStorage.setItem('sumar-tema', t), tema)
  await p.goto(base + ruta, { waitUntil: 'load', timeout: 110000 })
  await p.addStyleTag({ content: '*{content-visibility:visible!important;animation:none!important;transition:none!important}nextjs-portal{display:none}.barra{position:relative!important;top:0}' })
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)) } scrollTo(0, 0) })
  await p.waitForTimeout(700)
  const textos = await p.evaluate(() => {
    const l = [], r = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const cv = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true })
    const rgb = (s) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data] }
    for (let n; (n = r.nextNode()); ) {
      if (!n.data.trim()) continue
      const e = n.parentElement, s = getComputedStyle(e)
      if (/SCRIPT|STYLE|NOSCRIPT|TEMPLATE/.test(e.tagName) || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.closest('[disabled],[aria-hidden=true],.salto,.oculto')) continue
      const g = document.createRange(); g.selectNodeContents(n)
      const px = parseFloat(s.fontSize), grande = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700)
      for (const q of g.getClientRects()) if (q.width > 3 && q.height > 3) l.push({ t: n.data.trim().slice(0, 40), x: q.x + scrollX, y: q.y + scrollY + q.height * 0.2, w: q.width, h: q.height * 0.56, c: rgb(s.color), min: grande ? 3 : 4.5 })
    }
    return l
  })
  await p.addStyleTag({ content: '*{color:transparent!important;text-decoration-color:transparent!important;caret-color:transparent!important}' })
  const foto = (await p.screenshot({ fullPage: true })).toString('base64')
  const q0 = await c.newPage() // en blanco: la regla de seguridad de la tienda no deja leer la foto desde su página
  const r = await q0.evaluate(async ([foto, textos]) => {
    const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + foto)).blob())
    const cv = new OffscreenCanvas(i.width, i.height).getContext('2d', { willReadFrequently: true }); cv.drawImage(i, 0, 0)
    const lum = (r, g, b) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
    const out = []
    for (const t of textos) {
      const x = Math.max(0, t.x | 0), y = Math.max(0, t.y | 0), w = Math.min(i.width - x, t.w | 0), h = Math.min(i.height - y, t.h | 0)
      if (w < 2 || h < 2) continue
      const d = cv.getImageData(x, y, w, h).data, l = lum(...t.c), v = []
      // por cuadros de 6 px: una raya fina detrás no cuenta, una mancha sí
      for (let a = 0; a + 6 <= h; a += 6) for (let b = 0; b + 6 <= w; b += 6) { let s = 0; for (let m = 0; m < 6; m += 2) for (let n = 0; n < 6; n += 2) { const k = ((a + m) * w + b + n) * 4; s += lum(d[k], d[k + 1], d[k + 2]) } s /= 9; v.push((Math.max(s, l) + 0.05) / (Math.min(s, l) + 0.05)) }
      v.sort((a, z) => a - z)
      const q = v[Math.floor(v.length * 0.06)]
      if (q < t.min) out.push(`${q.toFixed(1)} «${t.t}» x${x} y${y}`)
    }
    return [out, textos.length]
  }, [foto, textos]).catch((e) => [['ERR ' + e.message.slice(0, 200)], 0])
  malos += r[0].length
  console.log(`${ruta} ${w} ${tema}: ${r[1]} textos, ${r[0].length} bajos`); r[0].forEach((x) => console.log('   ' + x))
  await c.close()
}
await b.close()
process.exitCode = malos ? 1 : 0
