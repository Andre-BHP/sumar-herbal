// Calcula una vez los reflejos del estudio (luces de caja sobre los frascos) y los guarda listos para la tarjeta de video,
// en public/3d/entorno-<contenido>.bin (y .bin.gz). Antes cada visita los calculaba: tres programas y 0.6 s.
// Uso, desde web/: node scripts/entorno.mjs   (solo si cambian estas luces o la versión de three)
import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import crypto from 'node:crypto'
import fs from 'node:fs'
import zlib from 'node:zlib'

const codigo = `
import * as T from 'three'
const P = Math.PI, r = new T.WebGLRenderer(), s = new T.Scene(); s.background = new T.Color(0.5, 0.47, 0.45)
const luz = (w, h, x, y, z, k, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
luz(2.2, 9, 6, 2, 4, 11, 0xfff0dc); luz(1.1, 9, -6, 1, 3, 5); luz(12, 12, 0, 9, 0, 2.2, 0xd6e6ff); luz(3, 5, -3, 2, -7, 3, 0xffd9b0); luz(14, 3, 0, 0.5, -9, 1.6, 0xffc9a0)
const suelo = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ color: 0x5a3a2c })); suelo.rotation.x = -P / 2; suelo.position.y = -3; s.add(suelo)
r.toneMapping = T.NoToneMapping
const rt = new T.PMREMGenerator(r).fromScene(s, 0.02, 0.1, 100, { size: 128 }), { width: w, height: h } = rt
const medios = new Uint16Array(w * h * 4); r.readRenderTargetPixels(rt, 0, 0, w, h, medios)
// Medio flotante (10 bits) a 11 y 10 bits sin signo: se quitan los últimos 4 (o 5) de la mantisa, redondeando.
const corta = (m, q) => (m & 0x8000 ? 0 : Math.min((m + (1 << (q - 1))) >> q, (0x7bff >> q)))
const o = new Uint32Array(w * h); for (let k = 0; k < o.length; k++) o[k] = corta(medios[k * 4], 4) | (corta(medios[k * 4 + 1], 4) << 11) | (corta(medios[k * 4 + 2], 5) << 22)
let t = ''; for (const b of new Uint8Array(o.buffer)) t += String.fromCharCode(b)
window.sale = { w, h, datos: btoa(t) }`
const js = await build({ stdin: { contents: codigo, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife' })
const b = await chromium.launch({ channel: 'msedge', args: ['--ignore-gpu-blocklist'] }), p = await b.newPage()
p.on('pageerror', (e) => console.log(e.message))
await p.addScriptTag({ content: js.outputFiles[0].text })
const { w, h, datos } = await p.evaluate(() => window.sale)
await b.close()
if (w !== 384 || h !== 512) throw new Error(`medidas inesperadas: ${w}x${h}`)
const bin = Buffer.from(datos, 'base64'), nombre = `entorno-${crypto.createHash('sha1').update(bin).digest('hex').slice(0, 8)}.bin`
fs.rmSync('public/3d', { recursive: true, force: true }); fs.mkdirSync('public/3d', { recursive: true })
fs.writeFileSync('public/3d/' + nombre, bin)
fs.writeFileSync('public/3d/' + nombre + '.gz', zlib.gzipSync(bin, { level: 9 }))
fs.writeFileSync('src/patio/entorno.json', JSON.stringify({ archivo: '/3d/' + nombre }) + '\n')
console.log(nombre, bin.length, 'bytes;', fs.statSync('public/3d/' + nombre + '.gz').size, 'comprimido')
