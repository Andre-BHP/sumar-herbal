// Sección 6: silueta de cada pantalla sin texto y en gris; y las trece sin nombre. node mini.mjs
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'
const { chromium } = createRequire(path.resolve('../../web/package.json'))('@playwright/test'), b = await chromium.launch({ channel: 'msedge' })
for (const n of ['pa_m', 'pb_m', 'li_m', 'pr_m', 'bo_m', 'bo_0', 'bo_1', 'bo_8', 'da_m', 'pg_m']) { const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); await p.goto(pathToFileURL(path.resolve(n + '.html')).href); await p.addStyleTag({ content: '*{color:transparent!important;text-decoration-color:transparent!important;border-bottom-color:transparent!important}html{filter:grayscale(1)}' }); await p.waitForTimeout(300); await p.screenshot({ path: `f/min_${n}.png` }); await p.close() }
// sin pigmento: el texto blanco pasa a tinta para que se vea la composición
for (const n of ['pa_m', 'li_m', 'pr_m', 'bo_m', 'pg_m']) { const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); await p.goto(pathToFileURL(path.resolve('sp_' + n + '.html')).href); await p.addStyleTag({ content: '*{color:#1f1a28!important}' }); await p.waitForTimeout(400); await p.screenshot({ path: `f/sp_${n}_foto.png` }); await p.close() }
await b.close()
