// node escenas.mjs pagina.html muestras escena[,escena]   → arma cada escena en la página y la pinta trazador.exe en escenas/
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { execFileSync } from 'node:child_process'
const { chromium } = createRequire(path.resolve('../../web/package.json'))('@playwright/test'), [, , f, spp, l] = process.argv, T = path.join(os.tmpdir(), 'sumar_luz')
fs.mkdirSync('escenas', { recursive: true }); fs.mkdirSync(T, { recursive: true })
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--allow-file-access-from-files'] }), p = await b.newPage()
p.on('pageerror', (e) => console.log('ERROR', e.message)); await p.goto(pathToFileURL(path.resolve(f)).href); await p.waitForFunction(() => window.hecho)
for (const n of l.split(',')) { const g = await p.evaluate((n) => pinta(n), n); const N = g.t.map((d, i) => { fs.writeFileSync(path.join(T, `${n}_${i}.png`), Buffer.from(d.split(',')[1], 'base64')); return `${n}_${i}.png` }); fs.writeFileSync(path.join(T, n + '.txt'), [g.c, N.length, ...N, ...g.p].join('\n')); process.stdout.write(execFileSync(path.join(os.tmpdir(), 'trazador.exe'), [path.join(T, n + '.txt'), path.resolve(`escenas/${f.slice(0, 2)}_${n}.png`), spp])) }
await b.close()
