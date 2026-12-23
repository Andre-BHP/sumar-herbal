// Compara la portada de dos versiones (la primera arriba, la segunda abajo) a 390 y 1440, de día y de noche.
// Uso: node scripts/medir/lado.mjs CARPETA [puertos=4101,4100] [un solo navegador para todo=no|si] [ancho] [tema]
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const [S, puertos = '4101,4100', junto = 'no', soloAncho, soloTema] = process.argv.slice(2)
const PATIOS = [0, 1, 3, 5]
const abre = async () => {
  const srv = await chromium.launchServer({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist'] })
  return { srv, b: await chromium.connect(srv.wsEndpoint()) }
}
let nav = await abre()
for (const [w, h] of [[390, 844], [1440, 900]].filter(([w]) => !soloAncho || +soloAncho === w))
  for (const tema of ['claro', 'oscuro'].filter((t) => !soloTema || soloTema === t)) {
    const filas = []
    for (const u of puertos.split(',')) {
      const quien = `${u} ${w} ${tema}`
      const ctx = await nav.b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 800 ? 2 : 1, isMobile: w < 800, hasTouch: w < 800 })
      await ctx.addInitScript((t) => localStorage.setItem('sumar-tema', t), tema)
      const p = await ctx.newPage()
      const donde = { paso: 'cargar' }
      p.on('crash', () => console.log(quien, 'SE CAYÓ al', donde.paso))
      p.on('pageerror', (e) => console.log(quien, e.message))
      p.on('console', (m) => (m.type() === 'error' || /3D en/.test(m.text())) && console.log(quien, m.text()))
      const t = []
      try {
        await p.goto(`http://localhost:${u}/sumar-herbal/`)
        await p.mouse.move(20, 300)
        await p.mouse.wheel(0, 1)
        await p.waitForFunction(() => window.patio, null, { timeout: 60000 })
        await p.waitForTimeout(7000)
        for (const i of PATIOS) {
          donde.paso = `ver el patio ${i}`
          await p.evaluate((i) => scrollTo({ top: i ? (i + 0.18) * document.querySelector('.paso').offsetHeight : 0, behavior: 'instant' }), i)
          await p.waitForTimeout(3500)
          t.push(await sharp(await p.screenshot()).resize({ width: w < 800 ? 390 : 720 }).toBuffer())
        }
        await ctx.close()
      } catch (e) {
        console.log(quien, e.message.split('\n')[0])
      }
      filas.push(t)
      if (junto !== 'si') {
        nav.srv.kill()
        nav = await abre()
      }
    }
    const listas = filas.flat()
    if (!listas.length) continue
    const { width: W, height: H } = await sharp(listas[0]).metadata()
    await sharp({ create: { width: W * PATIOS.length, height: H * filas.length, channels: 3, background: '#fff' } })
      .composite(filas.flatMap((t, f) => t.map((input, c) => ({ input, left: c * W, top: f * H }))))
      .png()
      .toFile(`${S}/ab-${w}-${tema}.png`)
    console.log(`ab-${w}-${tema}.png`)
  }
nav.srv.kill()
process.exit(0)
