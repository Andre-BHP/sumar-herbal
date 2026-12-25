// Traza de Chrome al usar la portada en un celular de 390 px: qué etapa y qué función se llevan el tiempo.
// Uso: node scripts/medir/traza.mjs URL salto|scroll|rueda|barrido [CPU=4] [archivo.json para abrir en DevTools]
import { writeFileSync } from 'node:fs'
import { abrir } from './navegador.mjs'

const [url, caso = 'salto', cpu = '4', archivo] = process.argv.slice(2)
const { b, ctx, p, cerrar } = await abrir('celular')
const cdp = await ctx.newCDPSession(p)
const nav = await b.newBrowserCDPSession()
// CSSX: reglas de más, para probar una sospecha sin compilar.
if (process.env.CSSX) await p.addInitScript((css) => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = css; document.head.append(s) }), process.env.CSSX)
// «barrido»: el recorrido de barrido.mjs, sin tocar antes; React arranca con ese primer desplazamiento.
const barrido = caso === 'barrido'
if (barrido) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu })
await p.goto(url, { waitUntil: 'load' })
if (!barrido) {
  await p.waitForTimeout(1500)
  await p.touchscreen.tap(195, 600)
  await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 90000 })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: +cpu })
}
await p.waitForTimeout(4000)

const ev = []
nav.on('Tracing.dataCollected', (d) => ev.push(...d.value))
await nav.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-v8.cpu_profiler', 'toplevel', 'gpu', 'cc', 'blink.user_timing'], excludedCategories: ['*'] } })
await p.evaluate(() => performance.mark('INICIO'))
if (caso === 'salto') {
  const c = await p.locator('.ruta a').nth(4).boundingBox()
  await p.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2)
  await p.waitForTimeout(4000)
} else if (caso === 'rueda') {
  for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 500); await p.waitForTimeout(400) }
} else if (barrido) {
  await p.evaluate(() => new Promise((ok) => {
    const H = document.documentElement.scrollHeight - innerHeight, t0 = performance.now()
    const f = (t) => { const a = (t - t0) / 6000; scrollTo({ top: H * Math.min(a, 1), behavior: 'instant' }); a < 1 ? requestAnimationFrame(f) : ok() }
    requestAnimationFrame(f)
  }))
} else {
  await p.evaluate(() => new Promise((ok) => {
    const t0 = performance.now(), y0 = scrollY
    const f = (t) => { scrollTo({ top: y0 + (Math.max(0, t - t0) / 4000) * innerHeight * 4, behavior: 'instant' }); t - t0 < 4000 ? requestAnimationFrame(f) : ok() }
    requestAnimationFrame(f)
  }))
}
await p.evaluate(() => performance.mark('FIN'))
const fin = new Promise((ok) => nav.once('Tracing.tracingComplete', ok))
await nav.send('Tracing.end'); await fin
await cerrar()
if (archivo) writeFileSync(archivo, JSON.stringify({ traceEvents: ev }))

const ini = ev.find((e) => e.name === 'INICIO' && e.cat.includes('user_timing')), t0 = ini.ts, t1 = ev.find((e) => e.name === 'FIN' && e.pid === ini.pid).ts
const nombres = new Map(ev.filter((e) => e.name === 'thread_name').map((e) => [`${e.pid}:${e.tid}`, e.args.name]))
const ms = (x) => (x / 1000).toFixed(0)
console.log(`${caso} cpu ${cpu}, ${ms(t1 - t0)} ms`)

const peor = (n) => { const d = ev.filter((e) => e.ph === 'X' && e.name === n && e.ts >= t0 && e.ts < t1).map((e) => e.dur).sort((a, z) => z - a); return `${d.slice(0, 4).map(ms).join(', ') || 0} (suma ${ms(d.reduce((a, z) => a + z, 0))})` }
console.log(`Pintado de la página en la tarjeta, lo más largo: ${peor('RasterDecoderImpl::DoEndRasterCHROMIUM')} ms\nLa página espera al compositor: ${peor('LayerTreeHost::WaitForCommitCompletion')} ms`)

// Tiempo propio de cada etapa, por hilo.
const hilos = new Map()
for (const e of ev) if (e.ph === 'X' && e.ts >= t0 && e.ts < t1) { const k = `${e.pid}:${e.tid}`; if (!hilos.has(k)) hilos.set(k, []); hilos.get(k).push(e) }
const propio = (es) => {
  es.sort((a, z) => a.ts - z.ts || z.dur - a.dur)
  const pila = []
  for (const e of es) { e.hijos = 0; while (pila.length && pila.at(-1).ts + pila.at(-1).dur <= e.ts) pila.pop(); if (pila.length) pila.at(-1).hijos += e.dur; else e.raiz = true; pila.push(e) }
  return es
}
const suma = (es, n) => { const o = {}; for (const e of es) { const k = e.name + (e.args?.data?.type ? ':' + e.args.data.type : ''); o[k] = (o[k] ?? 0) + e.dur - e.hijos }; return Object.entries(o).sort((a, z) => z[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${ms(v)}`).join(', ') }
for (const [k, es] of [...hilos].map(([k, es]) => [k, propio(es)]).sort((a, z) => z[1].reduce((s, e) => s + (e.raiz ? e.dur : 0), 0) - a[1].reduce((s, e) => s + (e.raiz ? e.dur : 0), 0)).slice(0, 7))
  console.log(`\n[${nombres.get(k) ?? k}${k.startsWith(ini.pid + ':') ? '' : ' (otro proceso)'}] ocupado ${ms(es.reduce((s, e) => s + (e.raiz ? e.dur : 0), 0))} ms\n   ${suma(es, 14)}`)

// Muestras de JavaScript del hilo principal.
const nodos = new Map(), muestras = []
const perfiles = ev.filter((e) => (e.name === 'Profile' || e.name === 'ProfileChunk') && e.pid === ini.pid).sort((a, z) => a.ts - z.ts)
const reloj = {}
for (const e of perfiles) {
  if (e.name === 'Profile') { reloj[e.id] = e.args.data.startTime; continue }
  const d = e.args.data, c = d.cpuProfile ?? {}
  for (const n of c.nodes ?? []) nodos.set(e.id + n.id, { ...n, padre: n.parent && e.id + n.parent })
  ;(c.samples ?? []).forEach((s, i) => { reloj[e.id] += d.timeDeltas[i]; muestras.push([reloj[e.id], d.timeDeltas[i], e.id + s, e.id]) })
}
const nom = (n) => `${n.callFrame.functionName || '(anónima)'} ${(n.callFrame.url || '').split('/').pop().slice(0, 14)}:${n.callFrame.lineNumber ?? ''}:${n.callFrame.columnNumber ?? ''}`
const funciones = (a, z, cuantas) => {
  const pr = {}, to = {}
  for (const [t, d, id] of muestras) {
    if (t < a || t > z) continue
    let n = nodos.get(id); if (!n) continue
    const k = nom(n); if (/^\((idle|program|root)\)/.test(k)) continue
    pr[k] = (pr[k] ?? 0) + d
    const vistos = new Set(); for (; n; n = nodos.get(n.padre)) { const q = nom(n); if (!vistos.has(q)) { vistos.add(q); to[q] = (to[q] ?? 0) + d } }
  }
  const f = (o) => Object.entries(o).filter(([k]) => !/^\(root/.test(k)).sort((x, y) => y[1] - x[1]).slice(0, cuantas).map(([k, v]) => `${ms(v)} ${k}`).join('\n     ')
  return `   propio:\n     ${f(pr)}\n   con lo que llama:\n     ${f(to)}`
}
console.log('\nFunciones, todo el tramo\n' + funciones(t0, t1, 16))

// Las tareas más largas del hilo principal, por dentro.
const princ = [...hilos.entries()].find(([k]) => k === `${ini.pid}:${ini.tid}`)[1]
const tareas = princ.filter((e) => e.raiz).sort((a, z) => z.dur - a.dur)
console.log(`\nTareas de más de 50 ms: ${tareas.filter((e) => e.dur > 5e4).length}`)
for (const t of tareas.slice(0, 4)) {
  console.log(`\n== tarea de ${ms(t.dur)} ms, a los ${ms(t.ts - t0)} ms\n   ${suma(princ.filter((e) => e.ts >= t.ts && e.ts < t.ts + t.dur), 9)}`)
  for (const e of princ.filter((e) => ['UpdateLayoutTree', 'Layout'].includes(e.name) && e.dur > 15e3 && e.ts >= t.ts && e.ts < t.ts + t.dur)) console.log('   ', e.name, ms(e.dur), 'ms', JSON.stringify(e.args.beginData ?? e.args).slice(0, 160), 'elementos', e.args.elementCount ?? e.args.beginData?.totalObjects ?? '')
  console.log(funciones(t.ts, t.ts + t.dur, 6))
}
