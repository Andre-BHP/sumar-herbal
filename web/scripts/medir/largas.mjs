// Qué hay dentro de cada tarea larga al desplazar y tocar la portada en celular (traza de Edge + perfil de CPU).
// Uso: node scripts/medir/largas.mjs URL [CPU=4] [cuántas=6] [simple: sin perfil de V8, estorba menos]
import { abrir } from './navegador.mjs'
const [url, cpu = '4', cuantas = '6', simple] = process.argv.slice(2)
const { ctx, p, b, cerrar } = await abrir('movil')
const cdp = await ctx.newCDPSession(p)
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu })
await p.goto(url, { waitUntil: 'load' })
await p.waitForTimeout(2000)
await p.touchscreen.tap(200, 700)
await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 60000 })
await p.waitForTimeout(4000)
const ev = []
cdp.on('Tracing.dataCollected', (d) => ev.push(...d.value))
await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'toplevel', ...(simple ? [] : ['disabled-by-default-v8.cpu_profiler'])] } })
for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(400) }
await p.touchscreen.tap(206, 40)
await p.waitForTimeout(1500)
const fin = new Promise((r) => cdp.once('Tracing.tracingComplete', r))
await cdp.send('Tracing.end')
await fin
await cerrar()
const hilo = ev.filter((e) => e.name === 'FunctionCall').reduce((m, e) => m.set(e.pid + ':' + e.tid, (m.get(e.pid + ':' + e.tid) ?? 0) + (e.dur ?? 0)), new Map())
const [ppal] = [...hilo].sort((a, z) => z[1] - a[1])[0]
const deHilo = ev.filter((e) => e.pid + ':' + e.tid === ppal)
const tareas = deHilo.filter((e) => e.name.endsWith('RunTask') && e.dur).sort((a, z) => z.dur - a.dur)
const vistas = new Set(), unicas = tareas.filter((t) => { const k = Math.round(t.ts / 1000); if (vistas.has(k)) return false; vistas.add(k); return true })
const t0 = Math.min(...deHilo.filter((e) => e.ts).map((e) => e.ts))
// Muestras de V8
const perfil = ev.find((e) => e.name === 'Profile' && e.pid + ':' + e.tid === ppal), nodos = new Map(), muestras = []
let reloj = perfil?.args.data.startTime
for (const c of ev.filter((e) => e.name === 'ProfileChunk' && e.pid === perfil?.pid && e.id === perfil?.id).sort((a, z) => a.ts - z.ts)) {
  for (const n of c.args.data.cpuProfile?.nodes ?? []) nodos.set(n.id, n)
  ;(c.args.data.cpuProfile?.samples ?? []).forEach((s, i) => { reloj += c.args.data.timeDeltas[i]; muestras.push([reloj, s, c.args.data.timeDeltas[i]]) })
}
console.log(`cpu ${cpu}: ${unicas.filter((t) => t.dur > 50000).length} largas de ${unicas.length}, mayor ${Math.round((unicas[0]?.dur ?? 0) / 1000)} ms`)
for (const t of unicas.slice(0, +cuantas)) {
  const dentro = deHilo.filter((e) => e.dur > 2000 && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && !/RunTask/.test(e.name)).sort((a, z) => z.dur - a.dur).slice(0, 7)
  console.log(`\n${Math.round(t.dur / 1000)} ms, a los ${Math.round((t.ts - t0) / 1000)} ms: ` + dentro.map((e) => `${e.name} ${Math.round(e.dur / 1000)}${e.args?.data?.functionName ? ' ' + e.args.data.functionName : ''}${e.args?.data?.type ? ' ' + e.args.data.type : ''}${e.args?.elementCount ? ' (' + e.args.elementCount + ')' : ''}`).join(', '))
  const f = {}
  for (const [r, s, d] of muestras) if (r >= t.ts && r <= t.ts + t.dur) { const n = nodos.get(s)?.callFrame; const k = `${n?.functionName || '(anónima)'} ${(n?.url ?? '').split('/').pop().slice(0, 14)}:${n?.lineNumber}:${n?.columnNumber}`; f[k] = (f[k] ?? 0) + d }
  console.log('   ' + Object.entries(f).sort((a, z) => z[1] - a[1]).slice(0, 8).map(([k, v]) => `${Math.round(v / 1000)} ${k}`).join(' | '))
}
process.exit(0)
