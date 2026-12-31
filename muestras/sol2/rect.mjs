import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'
const { chromium } = createRequire(path.resolve('../../web/package.json'))('@playwright/test'), a = process.argv.slice(2)
const b = await chromium.launch({ channel: 'msedge' }), p = await b.newPage({ viewport: { width: +a[1], height: 900 } })
await p.goto(pathToFileURL(path.resolve(a[0])).href); await p.evaluate(() => document.fonts.ready)
console.log(JSON.stringify(await p.evaluate(() => { const o = [], hx = (c) => '#' + c.match(/\d+/g).slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('')
  for (const e of document.querySelectorAll('.q')) { const g = document.createRange(); g.selectNodeContents(e); const s = getComputedStyle(e), z = parseFloat(s.fontSize), L = [...g.getClientRects()].filter((r) => r.width > 2); for (const r of L) o.push({ r: [r.left, r.top + r.height * 0.12, r.right, r.bottom - r.height * 0.08], q: e.dataset.q, c: hx(s.color), z, t: e.textContent }) } return o })))
await b.close()
