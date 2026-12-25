/**
 * Panel nuevo (/panel) como lo usa quien atiende: entrar, atender un pedido de principio a fin, deshacer,
 * que cada rol vea y pueda solo lo suyo, y no perder lo escrito si la sesión se cierra.
 */
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import datos from '../datos-prueba.json' with { type: 'json' }
import { clavePrueba } from '../clave-prueba'

async function pedidoPagado(request: APIRequestContext, nombre: string) {
  const productos = await (await request.get('/api/productos?where[slug][equals]=microdosis-relax&depth=0')).json()
  const r = await request.post('/api/tienda/pedido', {
    data: {
      lineas: [{ productoId: productos.docs[0].id, cantidad: 2 }],
      cliente: { nombre, email: `panel+${Date.now()}@ejemplo.mx`, telefono: '3312345678' },
      envio: { calle: 'Calle 1', colonia: 'Centro', ciudad: 'Zapopan', estado: 'Jalisco', cp: '45100' },
    },
  })
  const { folio } = await r.json()
  const { id } = await (await request.post('/api/tienda/paypal/orden', { data: { folio } })).json()
  expect((await request.post(`/api/tienda/paypal/capturar/${id}`)).ok()).toBeTruthy()
  return folio as string
}

async function entrar(page: Page, email: string, ruta = '/panel') {
  await page.goto(ruta)
  await expect(page).toHaveURL(/\/panel\/entrar/)
  await page.getByLabel('Correo').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(clavePrueba())
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.waitForURL((u) => u.pathname + u.search === ruta)
}

async function sana(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).exclude('nextjs-portal').analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'desborde horizontal').toBeLessThanOrEqual(0)
}
const buscar = async (page: Page, folio: string) => {
  await page.goto(`/panel/pedidos?ver=todos&q=${folio}`)
  await page.locator('.c-pedido a').first().click()
  await expect(page.getByRole('button', { name: folio })).toBeVisible()
}
/** El cambio sale al terminar la espera de «Deshacer». */
const estadoReal = (page: Page, id: string) => async () => (await (await page.request.get(`/api/pedidos/${id}?depth=0`)).json()).estado

test('entrar: el mismo mensaje exista o no el correo, y regresa a donde iba', async ({ page, browser }) => {
  await page.goto('/panel/pedidos?ver=todos')
  await expect(page).toHaveURL(/\/panel\/entrar\?ir=/)
  await sana(page)
  const textos: string[] = []
  for (const email of ['nadie@ejemplo.mx', datos.ventasEmail]) {
    await page.getByLabel('Correo').fill(email)
    await page.getByLabel('Contraseña', { exact: true }).fill('no-es-esta')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page.locator('.error')).toContainText('no coinciden')
    textos.push(await page.locator('.error').innerText())
  }
  expect(textos[0]).toBe(textos[1])
  await page.getByRole('button', { name: 'Mostrar contraseña' }).click()
  await expect(page.locator('#clave, input[name=clave], .acceso input').last()).toHaveAttribute('type', 'text')
  // Sin JavaScript también se entra, y una clave mala regresa con su aviso.
  const sinJs = await browser.newContext({ javaScriptEnabled: false })
  const q = await sinJs.newPage()
  for (const [clave, llega] of [['no-es-esta', /entrar\?ir=.*no=1/], [clavePrueba(), /\/panel\/pedidos\?ver=todos$/]] as const) {
    await q.goto('/panel/pedidos?ver=todos')
    await q.getByLabel('Correo').fill(datos.ventasEmail)
    await q.getByLabel('Contraseña', { exact: true }).fill(clave)
    await q.keyboard.press('Enter')
    await expect(q).toHaveURL(llega)
  }
  await sinJs.close()
  // Una dirección de fuera no se usa como regreso.
  await page.goto('/panel/entrar?ir=https://ejemplo.com')
  await page.getByLabel('Correo').fill(datos.ventasEmail)
  await page.getByLabel('Contraseña', { exact: true }).fill(clavePrueba())
  await page.keyboard.press('Enter')
  await page.waitForURL((u) => u.pathname === '/panel')
})

test('atender un pedido de principio a fin desde el panel', async ({ page, request }) => {
  test.setTimeout(120_000)
  const folio = await pedidoPagado(request, 'Marta Panel')
  await entrar(page, datos.almacenEmail)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('por preparar')
  await sana(page)
  await buscar(page, folio)
  const id = page.url().split('/').pop()!
  await sana(page)

  // Deshacer: no se guarda nada.
  await page.getByRole('button', { name: 'Empezar a preparar' }).click()
  await expect(page.getByRole('heading', { name: 'Sigue enviarlo' })).toBeVisible()
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByRole('button', { name: 'Empezar a preparar' })).toBeVisible()
  expect(await estadoReal(page, id)()).toBe('pagado')

  await page.getByRole('button', { name: 'Empezar a preparar' }).click()
  // Lo que se va escribiendo no se pierde cuando el cambio se guarda.
  await page.getByLabel('Número de guía').fill('A MEDIAS')
  await expect.poll(estadoReal(page, id), { timeout: 20_000 }).toBe('preparando')
  await page.waitForTimeout(1500)
  await expect(page.getByLabel('Número de guía')).toHaveValue('A MEDIAS')
  await page.getByLabel('Número de guía').fill('')
  // Lo que falta lo dice el botón, y al tocarlo lleva al campo.
  await page.getByRole('button', { name: 'Falta el número de guía' }).click()
  await expect(page.getByLabel('Número de guía')).toBeFocused()
  await page.getByLabel('Paquetería').selectOption('DHL')
  await page.keyboard.press('Tab')
  await page.getByLabel('Número de guía').fill('PANEL-123')
  await page.getByRole('button', { name: 'Marcar como enviado' }).click()
  await expect(page.getByRole('heading', { name: 'Va en camino' })).toBeVisible()
  await expect.poll(estadoReal(page, id), { timeout: 20_000 }).toBe('enviado')
  await expect(page.getByText('Se envió')).toBeVisible()
  await expect(page.getByText('PANEL-123').first()).toBeVisible()
  // Quien va rápido no choca con su propio cambio: preparar y enviar sin esperar.
  const otro = await pedidoPagado(request, 'Va Rápido')
  await buscar(page, otro)
  const id2 = page.url().split('/').pop()!
  await page.getByRole('button', { name: 'Empezar a preparar' }).click()
  await page.getByLabel('Número de guía').fill('RAPIDO-1')
  await page.getByRole('button', { name: 'Marcar como enviado' }).click()
  await expect.poll(estadoReal(page, id2), { timeout: 20_000 }).toBe('enviado')
  await expect(page.locator('.aviso.mal')).toHaveCount(0)
  await page.goto(`/panel/pedidos/${id}`)
  // Almacén no reembolsa: ni lo ve ni puede llamando la acción.
  await expect(page.getByRole('button', { name: /Reembolsar/ })).toHaveCount(0)
  const r = await page.request.post('/api/panel/pedidos/estado', { data: { cambios: [{ id: Number(id), de: 'enviado' }], a: 'reembolsado' } })
  expect(r.status()).toBeGreaterThanOrEqual(400)
  expect(await estadoReal(page, id)()).toBe('enviado')

  await page.goto(`/panel/etiquetas?ids=${id}`)
  await expect(page.getByText('PANEL-123')).toBeVisible()
  await page.goto(`/panel/pedido/${id}?doc=comprobante`)
  await expect(page.getByRole('heading', { name: 'Comprobante de compra' })).toBeVisible()
})

test('si la sesión se cierra a media captura, se entra encima y no se pierde lo escrito', async ({ page, request }) => {
  const folio = await pedidoPagado(request, 'Sesión Cerrada')
  await entrar(page, datos.adminEmail)
  await buscar(page, folio)
  const id = page.url().split('/').pop()!
  await page.getByRole('button', { name: 'Reembolsar pedido' }).click()
  await expect(page.getByRole('dialog')).toContainText(folio)
  await sana(page)
  await page.getByLabel('Número de reembolso (opcional)').fill('REF-77')
  await page.context().clearCookies()
  await page.getByRole('button', { name: /Marcar .* como reembolsado/ }).click()
  const acceso = page.getByRole('dialog').filter({ has: page.getByLabel('Contraseña', { exact: true }) })
  await acceso.getByLabel('Correo').fill(datos.adminEmail)
  await acceso.getByLabel('Contraseña', { exact: true }).fill(clavePrueba())
  await acceso.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect.poll(estadoReal(page, id), { timeout: 20_000 }).toBe('reembolsado')
  await expect(page.getByText('REF-77')).toBeVisible()
})

test('cada rol ve lo suyo, y sin sesión o desde otro sitio no se puede nada', async ({ page, request, browser }) => {
  const sin = await browser.newContext()
  expect((await sin.request.post('/api/panel/pedidos/estado', { data: {} })).status()).toBeGreaterThanOrEqual(401)
  await sin.close()

  await entrar(page, datos.ventasEmail)
  const abreMas = async () => { const mas = page.getByRole('button', { name: 'Más' }); if (await mas.isVisible()) await mas.click() }
  await abreMas()
  await expect(page.getByRole('link', { name: 'Clientes' }).locator('visible=true')).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Bitácora' }).locator('visible=true')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Ajustes avanzados' }).locator('visible=true')).toHaveCount(0)
  const otro = await page.request.post('/api/panel/pedidos/estado', { headers: { Origin: 'https://ejemplo.com' }, data: { cambios: [{ id: 1, de: 'pagado' }], a: 'preparando' } })
  expect(otro.status()).toBe(403)

  // Una cuenta de cliente no entra al panel.
  const email = `cliente+${Date.now()}@ejemplo.mx`
  await request.post('/api/usuarios', { data: { nombre: 'Clienta Curiosa', email, password: 'clave-larga-123' } })
  const c = await browser.newContext()
  const p = await c.newPage()
  await p.goto('/panel/entrar')
  await p.getByLabel('Correo').fill(email)
  await p.getByLabel('Contraseña', { exact: true }).fill('clave-larga-123')
  await p.keyboard.press('Enter')
  await expect(p.locator('.error')).not.toBeEmpty()
  await p.goto('/panel')
  await expect(p).toHaveURL(/\/panel\/entrar/)
  await c.close()
})

test('pedidos: buscar, elegir varios y sin resultados, con teclado y en oscuro', async ({ page }) => {
  await entrar(page, datos.adminEmail, '/panel/pedidos?ver=todos')
  await page.evaluate(() => localStorage.setItem('sumar-tema', 'oscuro'))
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/oscuro/)
  await sana(page)
  await page.locator('tbody .c-sel input').nth(0).focus()
  await page.keyboard.press('Space')
  await page.locator('tbody .c-sel label').nth(1).click()
  await expect(page.getByRole('region', { name: 'Pedidos elegidos' })).toContainText('2 elegidos')
  await sana(page)
  await page.getByRole('searchbox').fill('no existe nadie así')
  await expect(page.getByRole('heading', { name: /Nada con/ })).toBeVisible()
  await sana(page)
  await page.getByRole('button', { name: 'Quitar la búsqueda' }).click()
  await expect(page.locator('.c-pedido a').first()).toBeVisible()
  await page.setViewportSize({ width: 320, height: 640 })
  await sana(page)
  await page.goto('/panel')
  await sana(page)
  // La gráfica se lee con el teclado.
  await page.getByRole('slider').focus()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.lectura')).toContainText('pedido')
})
