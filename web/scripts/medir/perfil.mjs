// Perfil de CPU desde la primera señal hasta que el 3D aparece. Tiempo propio y acumulado por función.
// Uso: node scripts/medir/perfil.mjs URL [movil|escritorio]
import { abrir } from './navegador.mjs'

const [url, equipo = 'movil'] = process.argv.slice(2)
const movil = equipo === 'movil'
const { ctx, p, cerrar } = await abrir(equipo)
const cdp = await ctx.newCDPSession(p)
await p.goto(url, { waitUntil: 'load' })
await p.waitForTimeout(1500)
await cdp.send('Profiler.enable')
await cdp.send('Profiler.setSamplingInterval', { interval: 500 })
await cdp.send('Profiler.start')
movil ? await p.touchscreen.tap(200, 700) : await p.mouse.move(500, 500)
await p.waitForFunction(() => document.documentElement.classList.contains('con3d'), null, { timeout: 60000 })
const { profile } = await cdp.send('Profiler.stop')
await cerrar()
const nodo = new Map(profile.nodes.map((n) => [n.id, n]))
const padre = new Map()
for (const n of profile.nodes) for (const h of n.children ?? []) padre.set(h, n.id)
const llave = (n) => `${n.callFrame.functionName || '(anónima)'} ${n.callFrame.url.split('/').pop().slice(0, 28)}:${n.callFrame.lineNumber + 1}:${n.callFrame.columnNumber + 1}`
const propio = {}, total = {}
profile.samples.forEach((id, i) => {
  const ms = profile.timeDeltas[i] / 1000
  const n = nodo.get(id)
  propio[llave(n)] = (propio[llave(n)] ?? 0) + ms
  const vistos = new Set()
  for (let x = id; x; x = padre.get(x)) { const k = llave(nodo.get(x)); if (!vistos.has(k)) { vistos.add(k); total[k] = (total[k] ?? 0) + ms } }
})
const top = (o, n) => Object.entries(o).filter(([k]) => !/^\((root|idle|program)\)/.test(k)).sort((a, z) => z[1] - a[1]).slice(0, n).map(([k, v]) => `  ${Math.round(v)} ms ${k}`).join('\n')
console.log(equipo, '\nPROPIO\n' + top(propio, 16), '\nACUMULADO\n' + top(total, 30))
