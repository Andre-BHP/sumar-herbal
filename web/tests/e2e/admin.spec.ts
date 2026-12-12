import { expect, test } from '@playwright/test'
import datos from '../datos-prueba.json' with { type: 'json' }
import { clavePrueba } from '../clave-prueba'

test('administrar en Payload: pedido pagado se marca enviado y el cliente lo ve', async ({ page, request }) => {
  const email = `cliente+${Date.now()}@ejemplo.mx`
  const productos = await (await request.get('/api/productos?where[slug][equals]=microdosis-relax&depth=0')).json()
  const pedido = await (
    await request.post('/api/tienda/pedido', {
      data: {
        lineas: [{ productoId: productos.docs[0].id, cantidad: 1 }],
        cliente: { nombre: 'Cliente Admin', email, telefono: '3312345678' },
        envio: { calle: 'Calle 1', colonia: 'Centro', ciudad: 'Zapopan', estado: 'Jalisco', cp: '45100' },
      },
    })
  ).json()
  const { id } = await (await request.post('/api/tienda/paypal/orden', { data: { folio: pedido.folio } })).json()
  expect((await request.post(`/api/tienda/paypal/capturar/${id}`)).ok()).toBeTruthy()

  await page.goto('/admin/login')
  await page.locator('#field-email').fill(datos.adminEmail)
  await page.locator('#field-password').fill(clavePrueba())
  await page.locator('form button[type="submit"]').click()
  await page.waitForURL((u) => u.pathname.startsWith('/admin') && !u.pathname.includes('login'))

  await page.goto('/admin/collections/pedidos')
  await page.getByRole('link', { name: pedido.folio }).click()
  await page.locator('#field-estado').click()
  await page.getByText('Enviado', { exact: true }).click()
  await page.locator('#field-paqueteria').fill('Estafeta')
  await page.locator('#field-guia').fill('123456789')
  await page.locator('#action-save').click()
  await expect(page.locator('#field-enviadoEn input')).not.toHaveValue('', { timeout: 15_000 })

  await page.goto('/rastrear')
  await page.getByLabel('Folio').fill(pedido.folio)
  await page.getByLabel('Correo').fill(email)
  await page.getByRole('button', { name: 'Buscar pedido' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('va en camino')
  await expect(page.getByText('123456789')).toBeVisible()
})

test('un cliente no puede leer pedidos por la API', async ({ request }) => {
  const email = `c+${Date.now()}@ejemplo.mx`
  await request.post('/api/usuarios', { data: { nombre: 'C', email, password: 'segura-12345' } })
  await request.post('/api/usuarios/login', { data: { email, password: 'segura-12345' } })
  const r = await request.get('/api/pedidos')
  expect(r.status()).toBe(403)
})
