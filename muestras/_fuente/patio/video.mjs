// Graba el recorrido cuadro por cuadro (30 por segundo) y lo arma con ffmpeg. Uso: node video.mjs <carpeta temporal> <salida.mp4>
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
const { chromium } = createRequire('C:/Users/andre/OneDrive/Documentos/Proyectos/SumarHerbal/web/package.json')('@playwright/test')
const [D, sal] = process.argv.slice(2); fs.mkdirSync(D, { recursive: true })
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } })
await p.goto('file:///C:/Users/andre/OneDrive/Documentos/Proyectos/SumarHerbal/muestras/d.html'); await p.waitForFunction(() => window.patio, null, { timeout: 60000 }); await p.waitForTimeout(3000)
await p.evaluate(() => { patio.activar(false); patio.activar = () => {}; patio.fijar(1); document.documentElement.style.scrollBehavior = 'auto' })
const alto = await p.evaluate(() => document.querySelector('.paso').offsetHeight), tope = await p.evaluate(() => document.querySelector('#todos').offsetTop)
// [segundos, destino de scroll, acción al empezar]
const guion = [[1.4, 0], [1.8, 1.18], [0.5, 1.18], [1.9, 1.18, '#microdosis [data-slug=propoleo-natural]'], [1.8, 2.18], [1.8, 2.18, '#tinturas [data-ir="1"]'], [1.8, 3.18], [0.4, 3.18], [1.8, 3.18, '#cuidado [data-slug=crema-corporal-humectante-250g]'], [1.2, 3.18, '#cuidado .boton[data-mas]'], [1.8, 4.18], [0.5, 4.18], [1.8, 5.18], [1.8, 5.18, '#aromaterapia [data-slug=aromazen-menta-cbd]'], [1.5, tope / alto], [0.7, tope / alto], [2.4, tope / alto + 0.8]]
let n = 0, t = 50000, y = 0; const ease = k => k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2
for (const [seg, hasta, clic] of guion) {
  if (clic) await p.evaluate(q => document.querySelector(q).click(), clic)
  const N = Math.round(seg * 30), y0 = y
  for (let i = 1; i <= N; i++) {
    y = y0 + (hasta - y0) * ease(i / N); t += 1000 / 30
    await p.evaluate(({ y, t }) => new Promise(r => { scrollTo(0, y); dispatchEvent(new Event('scroll')); patio.cuadro(t); requestAnimationFrame(() => r()) }), { y: y * alto, t })
    await p.screenshot({ path: `${D}/${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 })
  }
}
await b.close()
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${D}/%04d.jpg`, '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', sal]); console.log(n, 'cuadros')
