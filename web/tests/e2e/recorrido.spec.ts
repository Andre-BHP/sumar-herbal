import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const correo = () => `prueba+${Date.now()}${Math.floor(Math.random() * 1000)}@ejemplo.mx`

async function sinDesborde(page: Page) {
  const d = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(d, 'desborde horizontal').toBeLessThanOrEqual(0)
}

/** React tarda en llegar, como en un celular lento: lo que se toque antes se guarda y se hace una sola vez. */
const conReactTarde = (page: Page) => page.route('**/_next/static/chunks/**', async (r) => { await new Promise((k) => setTimeout(k, 1500)); await r.continue() })

test('lo que se toca o escribe antes de que arranque la página no se pierde', async ({ page }) => {
  await conReactTarde(page)
  await page.goto('/catalogo', { waitUntil: 'commit' })
  await page.getByRole('button', { name: /Agregar Microdosis Relax/ }).click()
  await page.getByRole('searchbox', { name: 'Buscar producto' }).pressSequentially('colitis')
  expect(await page.evaluate(() => Object.keys(document.querySelector('#q')!).some((k) => k.startsWith('__reactProps'))), 'React llegó antes de tiempo: la prueba no prueba nada').toBe(false)
  await expect(page.locator('.estante > *')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /Abrir bolsa, 1 producto\b/ })).toBeVisible()
})

test('portada: cada línea dice un precio y lleva a sus productos', async ({ page }) => {
  await page.goto('/')
  const lineas = page.locator('main .rotulo[href*="linea="]')
  await expect(lineas).toHaveCount(5)
  for (const l of await lineas.all()) await expect(l).toContainText(/\$\d/)
  await lineas.filter({ hasText: 'Tinturas' }).click()
  await expect(page).toHaveURL(/linea=/)
  await expect(page.getByRole('heading', { level: 1, name: 'Tinturas' })).toBeVisible()
  await expect(page.locator('.estante > *')).toHaveCount(4)
})

test('sin internet: avisa y se quita al volver', async ({ page, context }) => {
  await page.goto('/catalogo', { waitUntil: 'networkidle' })
  await context.setOffline(true)
  await expect(page.getByText(/sin internet/i)).toBeVisible()
  await context.setOffline(false)
  await expect(page.getByText(/sin internet/i)).toBeHidden()
})

test('comprar como invitado, pagar y rastrear', async ({ page }) => {
  const email = correo()
  await page.goto('/catalogo')
  await sinDesborde(page)
  await page.getByRole('searchbox', { name: 'Buscar producto' }).fill('relx')
  const tarjeta = page.locator('article', { hasText: 'Microdosis Relax' })
  await expect(tarjeta).toBeVisible()
  await tarjeta.getByRole('button', { name: /Agregar Microdosis Relax/ }).click()
  await page.getByRole('button', { name: /Abrir bolsa, 1 producto\b/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Microdosis Relax')
  // La hoja del pedido se dibuja: la franja mide y el frasco cabe en ella.
  const franja = page.getByRole('dialog').locator('.franja').first()
  await expect(franja).toBeVisible()
  await expect.poll(async () => {
    const [f, i] = [await franja.boundingBox(), await franja.locator('.pieza-hoja img').first().boundingBox()]
    return !!f && !!i && f.height > 60 && i.height > 40 && i.height < f.height * 1.3
  }).toBe(true)
  await page.getByRole('button', { name: 'Continuar al pago' }).click()

  await expect(page).toHaveURL(/\/checkout/)
  await expect(page.getByText('Total', { exact: true })).toBeVisible()
  await page.getByLabel('Nombre completo').fill('Prueba Recorrido')
  await page.getByLabel('Correo').fill(email)
  await page.getByLabel('Teléfono (10 dígitos)').fill('3312345678')
  await page.getByRole('button', { name: 'Continuar al envío' }).click()
  await page.getByLabel('Calle y número').fill('Av. Patria 100')
  await page.getByLabel('Colonia').fill('Centro')
  await page.getByLabel('Código postal').fill('45100')
  await page.getByRole('button', { name: 'Continuar al pago' }).click()

  const pagar = page.locator('[data-prueba="pagar-simulado"]')
  await expect(pagar).toBeVisible()
  await expect(pagar).toContainText(/Pagar \$\d/)
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([])
  await pagar.click()

  await expect(page).toHaveURL(/\/pedido\/SH-/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tu pago llegó')
  await expect(page.locator('.momentos')).toContainText('Pedido recibido')
  await expect(page.locator('.momentos')).not.toContainText('Pendiente de pago')
  const folio = page.url().split('/pedido/')[1]
  await sinDesborde(page)

  await page.goto('/rastrear')
  await page.getByLabel('Folio').fill(folio)
  await page.getByLabel('Correo').fill(email)
  await page.getByRole('button', { name: 'Buscar pedido' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tu pago llegó')
})

test('búsqueda tolerante con pg_trgm', async ({ page }) => {
  await page.goto('/catalogo')
  await page.getByRole('searchbox', { name: 'Buscar producto' }).fill('gastrits')
  await expect(page.locator('article', { hasText: 'Microdosis Gastritis' })).toBeVisible()
})

test('rastrear con correo equivocado no muestra el pedido', async ({ page }) => {
  await page.goto('/rastrear')
  await page.getByLabel('Folio').fill('SH-NOEXISTE00')
  await page.getByLabel('Correo').fill('nadie@ejemplo.mx')
  await page.getByRole('button', { name: 'Buscar pedido' }).click()
  await expect(page.locator('.aviso-error')).toContainText('No encontramos')
})

test('crear cuenta y ver mis pedidos', async ({ page }) => {
  await page.goto('/cuenta')
  await page.getByRole('tab', { name: 'Crear cuenta' }).click()
  await page.getByLabel('Nombre').fill('Cliente Prueba')
  await page.getByLabel('Correo').fill(correo())
  await page.getByLabel('Contraseña').fill('segura-12345')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hola')
  await expect(page.getByText('Aún no tienes pedidos')).toBeVisible()
})

for (const ruta of ['/', '/catalogo', '/producto/microdosis-relax', '/checkout', '/rastrear', '/cuenta', '/nosotros', '/legal/privacidad', '/no-existe']) {
  test(`accesibilidad sin violaciones en ${ruta}`, async ({ page }) => {
    await page.goto(ruta)
    await page.waitForLoadState('networkidle')
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([])
    await sinDesborde(page)
  })
}
