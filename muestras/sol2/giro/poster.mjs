// node giro/poster.mjs slug ancho hoja  -> f/giro_<slug>_<ancho>.png : el primer cuadro del visor, con su sombra
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { sirve } from './sirve.mjs'
const { chromium } = createRequire(path.resolve('../../web/package.json'))('@playwright/test'), [slug, ancho, hoja] = process.argv.slice(2), s = await sirve(4171)
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 700, height: 900 } }); p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()))
fs.writeFileSync('f_poster.html', `<!doctype html><body style="margin:0"><div class="giro" data-slug="${slug}" data-hoja="${hoja}" style="position:relative;width:600px;height:800px"><img class="giro-foto" style="position:absolute;left:0;top:0;width:600px;height:800px"></div>`)
await p.goto('http://127.0.0.1:4171/muestras/sol2/f_poster.html')
const u = await p.evaluate(async e => { const v = await (await import('/muestras/sol2/giro/listo/visor.js')).abre(document.querySelector('.giro'), document.querySelector('.giro-foto'), { quieto: true, escala: e }); v.cuadro(); return v.lienzo.toDataURL('image/png') }, ancho / 600)
fs.writeFileSync(`f/giro_${slug}_${ancho}.png`, Buffer.from(u.split(',')[1], 'base64')); await b.close(); s.close(); fs.unlinkSync('f_poster.html')
