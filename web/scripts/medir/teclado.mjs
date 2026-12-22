// Recorre cada página solo con Tab: que el foco se vea, no se pierda ni se atore, y que la bolsa se abra y cierre con teclado.
// También revisa zoom de 200 % (la mitad del ancho) sin scroll horizontal. Uso: node scripts/medir/teclado.mjs BASE/
import { abrir } from './navegador.mjs'
const base = process.argv[2]
const { ctx, cerrar } = await abrir('escritorio')
const p = await ctx.newPage()
await p.emulateMedia({ reducedMotion: 'reduce' })
let malas = 0
for (const r of ['', 'catalogo/', 'producto/microdosis-relax/', 'rastrear/', 'cuenta/', 'nosotros/', 'panel/', 'no-existe/']) {
  await p.setViewportSize({ width: 1440, height: 900 })
  await p.goto(base + r, { waitUntil: 'load' })
  await p.waitForTimeout(1500)
  const vistos = new Set(), sinFoco = []
  let n = 0
  for (; n < 160; n++) {
    await p.keyboard.press('Tab')
    const x = await p.evaluate(() => {
      const e = document.activeElement
      if (!e || e === document.body) return null
      e.__n ??= window.__k = (window.__k ?? 0) + 1
      const c = getComputedStyle(e), b = e.getBoundingClientRect()
      const anillo = (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || c.boxShadow !== 'none'
      return { id: e.__n, q: `${e.tagName.toLowerCase()} ${(e.getAttribute('aria-label') || e.textContent || e.name || '').trim().slice(0, 30)}`, anillo, visible: b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth }
    })
    if (!x || vistos.has(x.id)) break
    vistos.add(x.id)
    if (!x.anillo || !x.visible) sinFoco.push(`${x.q}${x.anillo ? '' : ' (sin anillo)'}${x.visible ? '' : ' (fuera de vista)'}`)
  }
  await p.setViewportSize({ width: 720, height: 450 })
  await p.waitForTimeout(700)
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (sinFoco.length || sobra > 0) malas++
  console.log(`${sinFoco.length || sobra > 0 ? 'MAL ' : 'bien'} /${r} ${vistos.size} paradas${sinFoco.length ? ' ' + JSON.stringify(sinFoco.slice(0, 6)) : ''}${sobra > 0 ? ` sobra ${sobra} px a 200 %` : ''}`)
}
await p.setViewportSize({ width: 1440, height: 900 })
await p.goto(base + 'catalogo/', { waitUntil: 'load' })
await p.waitForTimeout(1200)
const abre = p.getByRole('button', { name: /Abrir bolsa/ })
await abre.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(700)
const dentro = await p.evaluate(() => !!document.activeElement.closest('dialog,[role=dialog]'))
await p.keyboard.press('Escape'); await p.waitForTimeout(700)
const vuelve = await p.evaluate(() => /bolsa/i.test(document.activeElement.getAttribute('aria-label') || document.activeElement.textContent))
console.log(`bolsa: foco dentro ${dentro}, Escape cierra y regresa el foco ${vuelve}`)
await cerrar()
console.log(`${malas} páginas con defecto`)
process.exit(0)
