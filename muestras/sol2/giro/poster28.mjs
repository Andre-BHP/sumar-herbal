// node giro/poster28.mjs [slug ...]  -> f/g28/<slug>.png : el primer cuadro del visor de cada producto, con la sombra del color de su hoja. Luego: python giro/poster28.py
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { sirve } from './sirve.mjs'
const { chromium } = createRequire(path.resolve('../../web/package.json'))('@playwright/test'), H = JSON.parse(fs.readFileSync('../../web/src/sol/hojas.json')), L = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(H), s = await sirve(4171); fs.mkdirSync('f/g28', { recursive: true })
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 700, height: 900 } }); p.on('pageerror', e => console.log('ERROR', e.message))
fs.writeFileSync('f_poster.html', '<!doctype html><body style="margin:0"><div class="giro" style="position:relative;width:600px;height:800px"><img class="giro-foto" style="position:absolute;left:0;top:0;width:600px;height:800px"></div>')
for (const x of L) {
  await p.goto('http://127.0.0.1:4171/muestras/sol2/f_poster.html')
  const u = await p.evaluate(async ([x, c]) => { const k = document.querySelector('.giro'); k.dataset.slug = x; k.dataset.hoja = c; const v = await (await import('/muestras/sol2/giro/listo/visor.js')).abre(k, document.querySelector('.giro-foto'), { quieto: true, escala: 1300 / 600 }); v.cuadro(); return v.lienzo.toDataURL('image/png') }, [x, H[x][0]])
  fs.writeFileSync(`f/g28/${x}.png`, Buffer.from(u.split(',')[1], 'base64')); process.stdout.write('.')
}
await b.close(); s.close(); fs.unlinkSync('f_poster.html')
