// Prueba los controles de cada muestra y recorta zonas a tamaño real.
import { createRequire } from 'node:module'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
const aqui = dirname(fileURLToPath(import.meta.url)), SP = process.argv[2]
const { chromium } = createRequire(join(aqui, '../../web/package.json'))('@playwright/test')
const b = await chromium.launch({ channel: 'msedge' })
for (const d of ['a', 'b', 'c']) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
  const url = pathToFileURL(resolve(aqui, '..', `${d}.html`)).href
  await p.goto(url); await p.waitForTimeout(1250); await p.screenshot({ path: `${SP}/${d}-medio.png` })
  await p.waitForTimeout(3000)
  await p.locator('button[data-linea="CBD"]').click()
  const vis = await p.locator('[data-de]:visible').count()
  await p.locator('#todo').click()
  const todos = await p.locator('[data-de]:visible').count()
  await p.locator('[data-agregar="cbd-100"]').click()
  const total = await p.locator('[data-total]').first().textContent()
  await p.locator('[data-id="cbd-100"][data-mas="-1"]').click()
  let extra = ''
  if (d === 'a') { await p.locator('[data-vidrio=claro]').click(); await p.waitForTimeout(700); await p.locator('#vidrio').screenshot({ path: `${SP}/a-claro.png` }) }
  if (d === 'c') { await p.locator('[data-meter="cbd-100"]').click(); await p.locator('[data-meter="aromazen-lavanda"]').click(); await p.waitForTimeout(500); extra = await p.locator('#caja-total').textContent(); await p.locator('#caja').screenshot({ path: `${SP}/c-caja.png` }); await p.locator('#lineas-s').screenshot({ path: `${SP}/c-lineas.png` }) }
  await p.locator('#ficha').screenshot({ path: `${SP}/${d}-ficha.png` })
  console.log(d, 'CBD filtra:', vis, 'todo:', todos, 'total con CBD 100:', total, extra)
  await p.setViewportSize({ width: 390, height: 844 }); await p.reload(); await p.waitForTimeout(3600)
  await p.locator('#ficha').screenshot({ path: `${SP}/${d}-ficha-m.png` })
  await p.locator('#bolsa').screenshot({ path: `${SP}/${d}-bolsa-m.png` })
  const q = await b.newPage({ reducedMotion: 'reduce' }); await q.goto(url); console.log('  reducido, animaciones:', await q.evaluate(() => document.getAnimations().length)); await q.close(); await p.close()
}
await b.close()
