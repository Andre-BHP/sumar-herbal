// Comprueba los saltos con # de la portada: tocar un patio, enlace directo, atrás, clic con Ctrl, buscar y movimiento reducido.
// Uso: node scripts/medir/saltos.mjs BASE/
import { chromium } from '@playwright/test'
const base = process.argv[2]
const b = await chromium.launch({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist'] })
let mal = 0
const di = (bien, que, dato = '') => { if (!bien) mal++; console.log(bien ? 'bien' : 'MAL ', que, dato) }
const donde = () => {
  const e = document.querySelector('.paso.activo'), t = document.querySelector('#todos').getBoundingClientRect()
  return { activo: e?.id, y: Math.round(scrollY), hash: location.hash, todos: Math.round(t.top), piezas: document.querySelectorAll('#todos .pieza').length }
}
for (const [w, h, movil, reducedMotion] of [[390, 844, true, 'no-preference'], [1440, 900, false, 'no-preference'], [390, 844, true, 'reduce']]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: movil, hasTouch: movil, reducedMotion })
  const errores = []
  const abre = async (u) => {
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errores.push(e.message))
    p.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
    await p.goto(base + u)
    await p.waitForTimeout(1500)
    return p
  }
  const n = `${w}${reducedMotion === 'reduce' ? ' reducido' : ''}:`
  let p = await abre('')
  const ids = await p.evaluate(() => [...document.querySelectorAll('.paso:not(.portada)')].map((e) => e.id))
  for (const i of [4, 0, 2]) {
    await p.locator('.ruta a').nth(i).click()
    await p.waitForTimeout(3000)
    const d = await p.evaluate(donde)
    di(d.activo === ids[i], `${n} tocar ${ids[i]}`, JSON.stringify(d))
  }
  if (!movil) {
    const [otra] = await Promise.all([ctx.waitForEvent('page', { timeout: 5000 }).catch(() => []), p.locator('.ruta a').nth(1).click({ modifiers: ['Control'] })].map((x, i) => (i ? x : x.then((q) => q))))
    di(!!otra?.url, `${n} Ctrl y clic abre otra pestaña`)
    await otra?.close?.()
  }
  for (const i of [0, 4]) {
    await p.goBack()
    await p.waitForTimeout(2500)
    const d = await p.evaluate(donde)
    di(d.activo === ids[i] && d.hash === '#' + ids[i], `${n} atrás regresa a ${ids[i]}`, JSON.stringify(d))
  }
  await p.close()
  for (const [u, id] of [['#todos', 'todos'], [`#${ids[3]}`, ids[3]]]) {
    p = await abre(u)
    await p.waitForTimeout(3500)
    const d = await p.evaluate(donde)
    di(id === 'todos' ? Math.abs(d.todos) < 160 : d.activo === id, `${n} enlace directo ${u}`, JSON.stringify(d))
    if (id === 'todos') {
      di(d.piezas >= 28, `${n} piezas del catálogo`, d.piezas)
      await p.screenshot({ path: `${process.argv[3] ?? '.'}/todos-${w}-${reducedMotion}.png` })
    }
    await p.close()
  }
  di(!errores.length, `${n} consola`, [...new Set(errores)].join(' | ').slice(0, 300))
  await ctx.close()
}
await b.close()
console.log(mal ? `${mal} MAL` : 'todo bien')
process.exit(mal ? 1 : 0)
