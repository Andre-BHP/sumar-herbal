// Compara la portada de dos versiones (4101 arriba, 4100 abajo) a 390 y 1440, de día y de noche.
// Uso: node scripts/medir/lado.mjs CARPETA
import { chromium } from '@playwright/test'
import sharp from 'sharp'
const S = process.argv[2], anchos = [[390, 844], [1440, 900]]
const srv = await chromium.launchServer({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist'] })
const b = await chromium.connect(srv.wsEndpoint())
for (const [w, h] of anchos) for (const tema of ['claro', 'oscuro']) {
  const filas = []
  for (const u of ['4101', '4100']) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 800 ? 2 : 1, isMobile: w < 800, hasTouch: w < 800 })
    await ctx.addInitScript((t) => localStorage.setItem('sumar-tema', t), tema)
    const p = await ctx.newPage(); p.on('console', (m) => ['error', 'warning'].includes(m.type()) || /3D en/.test(m.text()) ? console.log(u, tema, w, m.text()) : 0); p.on('pageerror', (e) => console.log(u, e.message))
    await p.goto(`http://localhost:${u}/sumar-herbal/`); await p.mouse.move(20, 300); await p.mouse.wheel(0, 1)
    await p.waitForFunction(() => window.patio, null, { timeout: 60000 }); await p.waitForTimeout(4500)
    const t = []
    for (const i of [0, 1, 3, 5]) {
      await p.evaluate((i) => { const a = document.querySelector('.paso').offsetHeight; scrollTo({ top: i ? (i + .18) * a : 0, behavior: 'instant' }) }, i)
      await p.waitForTimeout(3800); t.push(await sharp(await p.screenshot()).resize({ width: w < 800 ? 390 : 720 }).toBuffer())
    }
    filas.push(t); await ctx.close()
  }
  const m = await sharp(filas[0][0]).metadata(), W = m.width, H = m.height
  await sharp({ create: { width: W * 4, height: H * 2, channels: 3, background: '#fff' } }).composite(filas.flatMap((t, f) => t.map((input, c) => ({ input, left: c * W, top: f * H })))).png().toFile(`${S}/ab-${w}-${tema}.png`)
}
srv.kill(); process.exit(0)
