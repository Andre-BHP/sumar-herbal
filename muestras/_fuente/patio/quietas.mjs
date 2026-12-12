// Saca las imágenes fijas del patio (carga y equipos sin 3D). Después hay que volver a correr construir.py.
import { createRequire } from 'node:module'
const { chromium } = createRequire('C:/Users/andre/OneDrive/Documentos/Proyectos/SumarHerbal/web/package.json')('@playwright/test')
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1600, height: 1000 } })
await p.goto('file:///C:/Users/andre/OneDrive/Documentos/Proyectos/SumarHerbal/muestras/d.html'); await p.waitForFunction(() => window.patio, null, { timeout: 60000 })
await p.addStyleTag({ content: 'body>*:not(.escena){visibility:hidden!important}' })
for (let i = 0; i < 6; i++) { await p.evaluate(i => { patio.fijar(1); patio.ir = () => {}; patio.saltar(i) }, i); await p.waitForTimeout(1800); await p.screenshot({ path: `quietas/${i}.png` }) }
await b.close()
