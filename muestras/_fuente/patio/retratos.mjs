// Saca retratos/<slug>.png. Uso: node retratos.mjs
import { createRequire } from 'node:module'
import fs from 'node:fs'
const R = 'C:/Users/andre/OneDrive/Documentos/Proyectos/SumarHerbal', req = createRequire(R + '/web/package.json'), { chromium } = req('@playwright/test')
const js = req('esbuild').buildSync({ entryPoints: ['retrato.js'], bundle: true, minify: true, format: 'iife', write: false, alias: { three: 'C:/dev/iroFactory/shared/vendor/three/three.module.min.js' } }).outputFiles[0].text
const b = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERROR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()))
const d = (f, t) => `data:${t};base64,` + fs.readFileSync(f).toString('base64')
await p.setContent(`<style>@font-face{font-family:Archivo;src:url(${d('../fuentes/archivo-var.woff2', 'font/woff2')});font-weight:100 900;font-stretch:62% 125%}</style><img id="l" src="${d(R + '/fotos/originales/logo.png', 'image/png')}">`)
await p.addScriptTag({ content: js })
const s = await p.evaluate(async () => { await Promise.all([document.fonts.load('900 100px Archivo'), document.fonts.load('500 20px Archivo'), l.decode()]); return retratos(l) })
fs.mkdirSync('retratos', { recursive: true }); for (const k in s) fs.writeFileSync(`retratos/${k}.png`, Buffer.from(s[k].split(',')[1], 'base64')); console.log(Object.keys(s).length, 'retratos'); await b.close()
