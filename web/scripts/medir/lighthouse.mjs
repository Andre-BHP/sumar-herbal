// Lighthouse, mediana de N corridas por página. Con CPU=2 se calibra para equipos lentos (el simulador ya supone uno rápido).
// Uso: CHROME_PATH=... LH=ruta/lighthouse/cli/index.js node scripts/medir/lighthouse.mjs N movil|escritorio CPU url...
import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const [n, equipo, cpu, ...urls] = process.argv.slice(2)
// Un solo navegador para todas las corridas (abrirlo y cerrarlo tarda más que medir); Lighthouse limpia la caché en cada una.
const puerto = 9400 + (process.pid % 500)
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-edge-'))
const nav = spawn(process.env.CHROME_PATH, ['--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${perfil}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' })
for (let i = 0; i < 40 && !(await fetch(`http://127.0.0.1:${puerto}/json/version`).catch(() => null)); i++) await new Promise((r) => setTimeout(r, 250))
const med = (l) => l.sort((a, z) => a - z)[Math.floor(l.length / 2)]
for (const u of urls) {
  const r = []
  for (let i = 0; i < +n; i++) {
    const out = path.join(os.tmpdir(), `lh-${process.pid}-${i}.json`)
    try {
      execFileSync(process.execPath, [process.env.LH, u, '--quiet', '--output=json', `--output-path=${out}`, '--only-categories=performance,accessibility,best-practices,seo', `--port=${puerto}`, ...(equipo === 'escritorio' ? ['--preset=desktop'] : [`--throttling.cpuSlowdownMultiplier=${cpu}`])], { stdio: 'ignore', timeout: 60000 })
    } catch {} // En Windows, Lighthouse a veces falla al borrar su carpeta temporal con el reporte ya escrito.
    if (fs.existsSync(out)) { r.push(JSON.parse(fs.readFileSync(out, 'utf8'))); fs.rmSync(out) }
  }
  for (const x of r) if (x.audits['cumulative-layout-shift'].numericValue > 0.05) console.log('  salto:', x.audits['cumulative-layout-shift'].displayValue, JSON.stringify((x.audits['layout-shifts']?.details?.items ?? []).slice(0, 3).map((i) => [i.score, i.node?.selector, i.subItems?.items?.map((s) => s.cause)])).slice(0, 500))
  const a = (k) => med(r.map((x) => x.audits[k].numericValue ?? NaN))
  const c = (k) => Math.round(med(r.map((x) => x.categories[k].score)) * 100)
  console.log(`${equipo} ${c('performance')} (a11y ${c('accessibility')}, prácticas ${c('best-practices')}, seo ${c('seo')}) LCP ${(a('largest-contentful-paint') / 1000).toFixed(1)} s, TBT ${Math.round(a('total-blocking-time'))} ms, CLS ${a('cumulative-layout-shift').toFixed(3)}  ${new URL(u).pathname}  n=${r.length}, equipo ${Math.round(med(r.map((x) => x.environment.benchmarkIndex)))}, LCP de cada una ${r.map((x) => (x.audits['largest-contentful-paint'].numericValue / 1000).toFixed(1)).join(' ')}, observado ${r.map((x) => Math.round(x.audits.metrics?.details?.items?.[0]?.observedLargestContentfulPaint ?? NaN)).join(' ')} ms`)
}
const cierra = () => { try { execFileSync('taskkill', ['/PID', String(nav.pid), '/T', '/F'], { stdio: 'ignore' }) } catch {} }
cierra()
fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
