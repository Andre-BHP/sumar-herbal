// node foto.mjs archivo.html salida.png ancho alto [espera ms]   (desde muestras/vuelta_dic30)
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
const { chromium } = createRequire(path.resolve('../../../web/package.json'))('@playwright/test')
const [, , a, s, w, h] = process.argv, [f, q] = a.split('?')
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--allow-file-access-from-files'] })
const p = await b.newPage({ viewport: { width: +w, height: +h } })
p.on('console', (m) => console.log(m.text())); p.on('pageerror', (e) => console.log('ERROR', e.message))
await p.goto(pathToFileURL(path.resolve(f)).href + (q ? '?' + q : ''))
await p.evaluate(() => document.fonts.ready)
await p.waitForFunction(() => window.listo !== false, null, { timeout: 580000 })
await p.screenshot({ path: s, fullPage: q?.startsWith('c') || q === 'todo' }); await b.close()
