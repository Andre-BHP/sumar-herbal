// node giro/arma.mjs  -> giro/listo/{giro,visor}.js  (esbuild de la tienda; nada nuevo instalado)
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import zlib from 'node:zlib'
const req = createRequire(path.resolve('../../web/package.json')), es = req('esbuild')
const base = { bundle: true, minify: true, format: 'esm', target: 'es2022', nodePaths: [path.resolve('../../web/node_modules')] }
await es.build({ ...base, entryPoints: ['giro/giro.js'], external: ['./visor.js'], outfile: 'giro/listo/giro.js' }); await es.build({ ...base, entryPoints: ['giro/visor.js'], outfile: 'giro/listo/visor.js' })
for (const f of ['giro', 'visor']) { const b = fs.readFileSync(`giro/listo/${f}.js`); console.log(f, (b.length / 1024).toFixed(1), 'KB,', (zlib.gzipSync(b, { level: 9 }).length / 1024).toFixed(1), 'gzip,', (zlib.brotliCompressSync(b).length / 1024).toFixed(1), 'brotli') }
