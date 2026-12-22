// Lighthouse, mediana de N corridas por página. Con CPU=2 se calibra para equipos lentos (el simulador ya supone uno rápido).
// Uso: CHROME_PATH=... LH=ruta/lighthouse/cli/index.js node scripts/medir/lighthouse.mjs N movil|escritorio CPU url...
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const [n, equipo, cpu, ...urls] = process.argv.slice(2)
const med = (l) => l.sort((a, z) => a - z)[Math.floor(l.length / 2)]
for (const u of urls) {
  const r = []
  for (let i = 0; i < +n; i++) {
    const out = path.join(os.tmpdir(), `lh-${process.pid}-${i}.json`)
    try {
      execFileSync(process.execPath, [process.env.LH, u, '--quiet', '--output=json', `--output-path=${out}`, '--only-categories=performance,accessibility,best-practices,seo', '--chrome-flags=--headless=new', ...(equipo === 'escritorio' ? ['--preset=desktop'] : [`--throttling.cpuSlowdownMultiplier=${cpu}`])], { stdio: 'ignore' })
    } catch {} // En Windows, Lighthouse a veces falla al borrar su carpeta temporal con el reporte ya escrito.
    if (fs.existsSync(out)) { r.push(JSON.parse(fs.readFileSync(out, 'utf8'))); fs.rmSync(out) }
  }
  const a = (k) => med(r.map((x) => x.audits[k].numericValue ?? NaN))
  const c = (k) => Math.round(med(r.map((x) => x.categories[k].score)) * 100)
  console.log(`${equipo} ${c('performance')} (a11y ${c('accessibility')}, prácticas ${c('best-practices')}, seo ${c('seo')}) LCP ${(a('largest-contentful-paint') / 1000).toFixed(1)} s, TBT ${Math.round(a('total-blocking-time'))} ms, CLS ${a('cumulative-layout-shift').toFixed(3)}  ${new URL(u).pathname}  n=${r.length}`)
}
