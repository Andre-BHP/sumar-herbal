// node foto.mjs pagina.html salida.png ancho [escala] [alto]
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'
const { chromium } = createRequire(path.resolve('../../web/package.json'))('@playwright/test'), a = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage({ viewport: { width: +a[2], height: +(a[4] ?? 900) }, deviceScaleFactor: +(a[3] ?? 1) })
await p.goto(pathToFileURL(path.resolve(a[0])).href); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: a[1], fullPage: !a[4] }); await b.close()
