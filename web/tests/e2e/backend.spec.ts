/**
 * Recorridos del backend completo, con capturas en ../capturas/backend (360 y 1440 px):
 * comprador invitado con cupón y tarjeta (Stripe simulado), comprador con cuenta y PayPal
 * simulado, y el panel con roles (tablero, pedido, comprobante, guía, Excel y tema oscuro).
 */
import { expect, test, type APIRequestContext, type Page, type TestInfo } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import datos from '../datos-prueba.json' with { type: 'json' }
import { clavePrueba } from '../clave-prueba'

const DESTINO = '../capturas/backend'
const correo = (p: string) => `${p}+${Date.now()}${Math.floor(Math.random() * 1000)}@ejemplo.mx`
const foto = (page: Page, info: TestInfo, nombre: string) =>
  page.screenshot({ path: `${DESTINO}/${nombre}-${info.project.name === 'movil' ? 360 : 1440}.png`, fullPage: true })

async function sinDesborde(page: Page) {
  const d = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(d, 'desborde horizontal').toBeLessThanOrEqual(0)
}

async function comoPersonal(request: APIRequestContext, email: string) {
  const r = await request.post('/api/usuarios/login', { data: { email, password: clavePrueba() } })
  expect(r.ok(), `entrar como ${email}`).toBeTruthy()
}

async function entrarPanel(page: Page, email: string) {
  await page.goto('/admin/login')
  await page.locator('#field-email').fill(email)
  await page.locator('#field-password').fill(clavePrueba())
  await page.locator('form button[type="submit"]').click()
  await page.waitForURL((u) => u.pathname.startsWith('/admin') && !u.pathname.includes('login'))
}

async function agregarYIr(page: Page, nombre: string) {
  await page.goto('/catalogo')
  const tarjeta = page.locator('article', { hasText: nombre }).first()
  await tarjeta.getByRole('button', { name: new RegExp(`Agregar ${nombre}`) }).click()
  await page.goto('/checkout')
  await expect(page.getByText('Total', { exact: true })).toBeVisible()
}

test.beforeAll(async ({ request }) => {
  await comoPersonal(request, datos.adminEmail)
  const previo = await (await request.get('/api/cupones?where[codigo][equals]=BIENVENIDA&depth=0')).json()
  const cupon = { codigo: 'BIENVENIDA', tipo: 'porcentaje', valor: 10, activo: true, nota: 'Cupón de prueba de los recorridos' }
  if (previo.docs?.[0]) await request.patch(`/api/cupones/${previo.docs[0].id}`, { data: cupon })
  else expect((await request.post('/api/cupones', { data: cupon })).ok()).toBeTruthy()
  await request.post('/api/globals/envio', {
    data: { costo: 150, gratisDesde: 1500, paqueteria: 'Estafeta', zonas: [{ nombre: 'Zona metropolitana', estados: ['Jalisco'], costo: 90, gratisDesde: 800 }] },
  })
  await request.post('/api/usuarios/logout')
})

test('invitado: cupón, envío por zona y pago con tarjeta (Stripe simulado)', async ({ page }, info) => {
  await agregarYIr(page, 'Microdosis Relax')
  await page.getByLabel('Nombre completo').fill('Rosa Invitada')
  await page.getByLabel('Correo').fill(correo('invitado'))
  await page.getByLabel('Teléfono (10 dígitos)').fill('3312345678')
  await page.getByLabel('Cupón').fill('bienvenida')
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page.getByText('Cupón BIENVENIDA aplicado.')).toBeVisible()
  await expect(page.getByText('Descuento (BIENVENIDA)')).toBeVisible()
  await foto(page, info, '01-checkout-cupon')
  await page.getByRole('button', { name: 'Continuar al envío' }).click()

  await page.getByLabel('Calle y número').fill('Calle 60 1')
  await page.getByLabel('Colonia').fill('Centro')
  await page.getByLabel('Código postal').fill('97000')
  await page.getByLabel('Ciudad o municipio').fill('Mérida')
  await page.locator('#estado').selectOption('Yucatán')
  await expect(page.locator('dd', { hasText: '$150' })).toBeVisible()
  await page.locator('#estado').selectOption('Jalisco')
  await expect(page.getByText('Envío (Zona metropolitana)')).toBeVisible()
  await page.getByRole('button', { name: 'Continuar al pago' }).click()

  const tarjeta = page.locator('[data-prueba="pagar-stripe-simulado"]')
  await expect(tarjeta).toBeVisible()
  await sinDesborde(page)
  await foto(page, info, '02-checkout-pago')
  await tarjeta.click()
  await expect(page).toHaveURL(/\/pedido\/SH-/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tu pago llegó')
  await expect(page.getByText('Descuento (BIENVENIDA)')).toBeVisible()
  await sinDesborde(page)
  await foto(page, info, '03-pedido-pagado')
})

test('con cuenta: guarda la dirección, paga con PayPal (simulado) y ve su historial', async ({ page }, info) => {
  await page.goto('/cuenta')
  await page.getByRole('tab', { name: 'Crear cuenta' }).click()
  await page.getByLabel('Nombre').fill('Laura Cliente')
  await page.getByLabel('Correo').fill(correo('cuenta'))
  await page.getByLabel('Contraseña').fill('segura-12345')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hola')

  await agregarYIr(page, 'Microdosis Relax')
  await expect(page.getByLabel('Nombre completo')).toHaveValue('Laura Cliente')
  await page.getByLabel('Teléfono (10 dígitos)').fill('3312345678')
  await page.getByRole('button', { name: 'Continuar al envío' }).click()
  await page.getByLabel('Calle y número').fill('Av. Patria 100')
  await page.getByLabel('Colonia').fill('Jardines Universidad')
  await page.getByLabel('Código postal').fill('45110')
  await page.getByText('Guardar esta dirección en mi cuenta').click()
  await page.getByRole('button', { name: 'Continuar al pago' }).click()
  await page.locator('[data-prueba="pagar-simulado"]').click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Tu pago llegó')

  await page.goto('/cuenta')
  await expect(page.locator('ul').getByText(/SH-/).first()).toBeVisible()
  await expect(page.getByText('Av. Patria 100, Jardines Universidad')).toBeVisible()
  await sinDesborde(page)
  await foto(page, info, '04-cuenta-pedidos-direcciones')

  await agregarYIr(page, 'Microdosis Relax')
  await page.getByLabel('Teléfono (10 dígitos)').fill('3312345678')
  await page.getByRole('button', { name: 'Continuar al envío' }).click()
  await expect(page.getByLabel('Calle y número')).toHaveValue('Av. Patria 100')
  await expect(page.getByLabel('Tus direcciones')).toBeVisible()
})

test('panel: tablero, almacén prepara y envía, comprobante, guía, Excel y bitácora', async ({ page, request }, info) => {
  const email = correo('panel')
  const productos = await (await request.get('/api/productos?where[slug][equals]=microdosis-relax&depth=0')).json()
  const pedido = await (
    await request.post('/api/tienda/pedido', {
      data: {
        lineas: [{ productoId: productos.docs[0].id, cantidad: 2 }],
        cliente: { nombre: 'Marta Panel', email, telefono: '3312345678' },
        envio: { calle: 'Calle 1', colonia: 'Centro', ciudad: 'Zapopan', estado: 'Jalisco', cp: '45100' },
      },
    })
  ).json()
  const { id } = await (await request.post('/api/tienda/paypal/orden', { data: { folio: pedido.folio } })).json()
  expect((await request.post(`/api/tienda/paypal/capturar/${id}`)).ok()).toBeTruthy()

  // Almacén: ve el tablero, prepara y envía; no ve cupones ni bitácora.
  await entrarPanel(page, datos.almacenEmail)
  await expect(page.getByRole('heading', { name: /Hola/ })).toBeVisible()
  const axe = await new AxeBuilder({ page }).include('section[aria-labelledby="tablero-titulo"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
  expect(axe.violations.map((v) => v.id)).toEqual([])
  await sinDesborde(page)
  await foto(page, info, '05-panel-tablero-almacen')
  await expect(page.locator('nav').getByText('Cupones')).toHaveCount(0)

  await page.goto('/admin/collections/pedidos')
  await page.getByRole('link', { name: pedido.folio }).click()
  await page.locator('#field-estado').click()
  await page.getByText('Preparando', { exact: true }).click()
  await page.locator('#action-save').click()
  await expect
    .poll(async () => (await (await page.request.get(page.url().replace('/admin/collections/', '/api/') + '?depth=0')).json()).estado, { timeout: 15_000 })
    .toBe('preparando')
  await page.reload()
  await page.locator('#field-estado').click()
  await page.getByText('Enviado', { exact: true }).click()
  await page.locator('#field-paqueteria').fill('Estafeta')
  await page.locator('#field-guia').fill('EST123456789')
  await page.locator('#action-save').click()
  await expect(page.locator('#field-enviadoEn input')).not.toHaveValue('', { timeout: 15_000 })
  await foto(page, info, '06-panel-pedido-enviado')

  const pedidoId = page.url().split('/').pop()
  await page.goto(`/panel/pedido/${pedidoId}?doc=comprobante`)
  await expect(page.getByRole('heading', { name: 'Comprobante de compra' })).toBeVisible()
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations.map((v) => v.id)).toEqual([])
  await foto(page, info, '07-comprobante')
  await page.goto(`/panel/pedido/${pedidoId}?doc=guia`)
  await expect(page.getByText('EST123456789')).toBeVisible()
  await foto(page, info, '08-etiqueta-envio')

  const sinPermiso = await page.request.get('/api/tienda/admin/exportar?tipo=clientes')
  expect(sinPermiso.status()).toBe(403)
  expect((await page.request.get('/api/cupones')).status()).toBe(403)
  await page.request.post('/api/usuarios/logout')

  // Administración: Excel, bitácora y tema oscuro.
  await entrarPanel(page, datos.adminEmail)
  const excel = await page.request.get('/api/tienda/admin/exportar?tipo=pedidos')
  expect(excel.status()).toBe(200)
  expect(excel.headers()['content-type']).toContain('spreadsheetml')
  expect((await excel.body()).subarray(0, 2).toString()).toBe('PK')

  await page.goto('/admin/collections/bitacora')
  await expect(page.getByText(new RegExp(`pedido ${pedido.folio}: preparando → enviado`))).toBeVisible()
  await foto(page, info, '09-panel-bitacora')

  await page.context().addCookies([{ name: 'payload-theme', value: 'dark', url: new URL(page.url()).origin }])
  await page.goto('/admin')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await sinDesborde(page)
  await foto(page, info, '10-panel-tablero-oscuro')

  await page.goto('/rastrear')
  await page.getByLabel('Folio').fill(pedido.folio)
  await page.getByLabel('Correo').fill(email)
  await page.getByRole('button', { name: 'Buscar pedido' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('va en camino')
  await foto(page, info, '11-rastrear-enviado')
})

test('ventas: exporta pedidos, no clientes; no edita productos', async ({ request }) => {
  await comoPersonal(request, datos.ventasEmail)
  expect((await request.get('/api/tienda/admin/exportar?tipo=pedidos')).status()).toBe(200)
  expect((await request.get('/api/tienda/admin/exportar?tipo=clientes')).status()).toBe(403)
  const p = await (await request.get('/api/productos?limit=1&depth=0')).json()
  expect((await request.patch(`/api/productos/${p.docs[0].id}`, { data: { precio: 1 } })).status()).toBe(403)
  expect((await request.get('/api/bitacora')).status()).toBe(403)
})

test('sin sesión no hay comprobante ni Excel', async ({ request }) => {
  expect((await request.get('/api/tienda/admin/exportar?tipo=pedidos')).status()).toBe(401)
  const r = await request.get('/panel/pedido/1?doc=comprobante', { maxRedirects: 0 })
  expect([302, 303, 307, 308]).toContain(r.status())
})
