import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const correo = () => `prueba+${Date.now()}${Math.floor(Math.random() * 1000)}@ejemplo.mx`

async function sinDesborde(page: Page) {
  const d = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(d, 'desborde horizontal').toBeLessThanOrEqual(0)
}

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
  await pagar.click()

  await expect(page).toHaveURL(/\/pedido\/SH-/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tu pago llegó')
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
