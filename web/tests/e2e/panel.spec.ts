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
  // Al refrescar los datos, el título llega un instante después que la página: se exige antes de revisar.
  await expect(page).toHaveTitle(/\S/)
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).exclude('nextjs-portal').analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'desborde horizontal').toBeLessThanOrEqual(0)
}
const buscar = async (page: Page, folio: string) => {
  await page.goto('/panel/pedidos?ver=todos')
  await page.getByRole('searchbox', { name: /folio/ }).fill(folio)
  await expect(page.locator('.c-pedido a')).toHaveCount(1)
  // Lo que se busca (nombres, teléfonos) nunca queda en la dirección.
  expect(page.url()).not.toContain(folio)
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

test('un toque antes de que arranque el panel se hace una sola vez', async ({ page, request }) => {
  await pedidoPagado(request, 'Toque Temprano')
  await entrar(page, datos.adminEmail)
  await page.route('**/_next/static/chunks/**', async (r) => { await new Promise((k) => setTimeout(k, 1500)); await r.continue() })
  await page.goto('/panel', { waitUntil: 'commit' })
  const quien = page.locator('.siguiente h2'), antes = await quien.innerText()
  await page.getByRole('button', { name: 'Empezar a preparar' }).click()
  expect(await quien.innerText()).toBe(antes)
  await expect(page.getByRole('button', { name: 'Deshacer' })).toHaveCount(1)
  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(quien).toHaveText(antes)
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
  await page.getByRole('searchbox', { name: /folio/ }).fill('no existe nadie así')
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

test('productos: cambiar en su lugar, deshacer, editar la ficha y no perder lo escrito', async ({ page }) => {
  test.setTimeout(120_000)
  await entrar(page, datos.adminEmail, '/panel/productos?ver=Tinturas')
  await sana(page)
  const pieza = page.locator('.estante .pieza').first()
  const nombre = await pieza.locator('.nombre').innerText()
  const precio = pieza.getByLabel(/Precio/)
  const antes = await precio.inputValue()
  await precio.fill(String(Number(antes) + 7))
  await precio.press('Enter')
  await expect(page.locator('.aviso')).toContainText(nombre)
  await page.locator('.aviso').getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.locator('.aviso').filter({ hasText: 'volvió a' })).toBeVisible()
  await expect(precio).toHaveValue(antes)
  await precio.fill('gratis')
  await precio.press('Enter')
  await expect(page.locator('.aviso.mal')).toContainText('El precio va de')
  await expect(precio).toHaveValue(antes)
  await precio.fill('999')
  await precio.press('Escape')
  await expect(precio).toHaveValue(antes)
  await page.getByRole('button', { name: 'Lista' }).click()
  await expect(page.locator('.tabla-pro')).toBeVisible()
  await sana(page)

  await page.getByRole('link', { name: nombre }).click()
  await expect(page.getByRole('heading', { level: 1, name: nombre })).toBeVisible()
  await sana(page)
  const previo = await page.getByLabel('Para qué acompaña').inputValue()
  const nuevo = `Descanso ${Date.now()}`
  await page.getByLabel('Para qué acompaña').fill('Cura el insomnio')
  await expect(page.getByText('Mejor no prometer que cura')).toBeVisible()
  await page.getByLabel('Para qué acompaña').fill(nuevo)
  await expect(page.locator('.guardar')).toContainText('Un cambio sin guardar')
  // Salir pregunta; recargar no lo pierde.
  await page.getByRole('link', { name: 'Productos' }).filter({ visible: true }).first().click()
  await expect(page.getByRole('dialog')).toContainText('cambios sin guardar')
  await sana(page)
  await page.keyboard.press('Escape')
  page.once('dialog', (d) => void d.accept())
  await page.reload()
  await expect(page.getByText('Aquí sigue lo que no habías guardado')).toBeVisible()
  await expect(page.getByLabel('Para qué acompaña')).toHaveValue(nuevo)
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.locator('.guardar')).toContainText('Todo guardado')
  await page.getByLabel('Para qué acompaña').fill(previo)
  await page.getByLabel('Nombre', { exact: true }).fill('')
  await page.getByRole('button', { name: 'Falta el nombre' }).click()
  await expect(page.getByLabel('Nombre', { exact: true })).toBeFocused()
  await page.getByLabel('Nombre', { exact: true }).fill(nombre)
  await page.getByRole('button', { name: 'Guardar cambios' }).click()
  await expect(page.locator('.guardar')).toContainText('Todo guardado')
})

test('fotos: subir con su avance, deshacer y acomodar la vitrina', async ({ page }) => {
  test.setTimeout(120_000)
  await entrar(page, datos.almacenEmail, '/panel/fotos?ver=Aromaterapia')
  await sana(page)
  const una = page.locator('.ordenable .pieza').first()
  const nombre = await una.locator('.nombre').innerText()
  const src = await una.locator('img').getAttribute('src')
  // Una foto apaisada de verdad, hecha en el navegador.
  const png = await page.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 })
    const k = c.getContext('2d')!
    k.fillStyle = '#e8d9c4'
    k.fillRect(0, 0, 1600, 900)
    k.fillStyle = '#7a1420'
    k.fillRect(700, 150, 200, 650)
    return c.toDataURL('image/jpeg').split(',')[1]
  })
  await una.locator('input[type=file]').setInputFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(png, 'base64') })
  await expect(page.getByRole('dialog', { name: 'Acomoda la foto' })).toBeVisible()
  await sana(page)
  await page.getByLabel('Acercar').fill('3')
  await page.locator('.recorte').press('ArrowLeft')
  await page.getByRole('button', { name: 'Girar' }).click()
  await page.getByRole('button', { name: 'Usar esta foto' }).click()
  await expect(page.locator('.aviso')).toContainText(`${nombre} ya tiene su foto nueva`, { timeout: 20_000 })
  await expect(una.locator('img')).toHaveAttribute('src', /foto-panel-/)
  await page.locator('.aviso').getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.locator('.aviso').filter({ hasText: 'volvió a su foto' })).toBeVisible()
  await expect(una.locator('img')).not.toHaveAttribute('src', /foto-panel-/)
  expect(src).toBeTruthy()

  await page.getByRole('button', { name: `Mover ${nombre} un lugar después` }).click()
  await expect(page.locator('.ordenable .pieza').nth(1).locator('.nombre')).toHaveText(nombre)
  await page.getByRole('button', { name: 'Dejarlo como estaba' }).click()
  await expect(page.locator('.ordenable .pieza').first().locator('.nombre')).toHaveText(nombre)
  await expect(page.getByRole('region', { name: 'Orden sin guardar' })).toHaveCount(0)
})

test('clientes y buscador: con teclado, y cada rol lo suyo', async ({ page, request, browser }) => {
  const folio = await pedidoPagado(request, 'Quetzalli Ñúñez')
  await entrar(page, datos.adminEmail, '/panel/clientes')
  await sana(page)
  const hallados = page.waitForResponse(/clientes\/lista/)
  await page.getByRole('searchbox', { name: /cliente/ }).fill('quetzalli nunez')
  await hallados
  await page.locator('.c-nombre a').first().click()
  await expect(page.getByRole('heading', { level: 1, name: 'Quetzalli Ñúñez' })).toBeVisible()
  expect(page.url()).not.toMatch(/@|%40|quetzalli/i)
  await sana(page)
  await page.goBack()
  await expect(page.getByRole('searchbox', { name: /cliente/ })).toHaveValue('quetzalli nunez')

  await page.keyboard.press('Control+k')
  const caja = page.getByRole('dialog', { name: 'Buscar en el panel' })
  await expect(caja).toBeVisible()
  await sana(page)
  await caja.getByRole('searchbox').fill(folio)
  await expect(caja.getByRole('link', { name: new RegExp(folio) })).toBeVisible()
  await sana(page)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Quetzalli Ñúñez' })).toBeVisible()
  await expect(page).toHaveURL(/\/panel\/pedidos\/\d+/)

  const c = await browser.newContext()
  const p = await c.newPage()
  await entrar(p, datos.almacenEmail, '/panel/clientes')
  await expect(p.getByRole('heading', { name: 'Esta parte no es de tu rol' })).toBeVisible()
  const r = await p.request.post('/api/panel/clientes/lista', { data: { orden: 'recientes', q: '', pagina: 1 }, headers: { origin: new URL(p.url()).origin } })
  expect(r.status()).toBe(403)
  await c.close()
})

test('cupones, envíos, equipo y bitácora: el día de quien administra', async ({ page, request }, info) => {
  await entrar(page, datos.adminEmail, '/panel/cupones')
  const codigo = `P${info.project.name.slice(0, 2).toUpperCase()}${Date.now().toString(36).toUpperCase()}`
  await page.getByRole('button', { name: 'Nuevo cupón' }).click()
  await sana(page)
  await page.getByLabel('Código').fill(codigo.toLowerCase())
  await page.getByLabel('Porcentaje', { exact: true }).fill('150')
  await expect(page.getByRole('button', { name: 'El porcentaje va de 1 a 100' })).toBeVisible()
  await page.getByLabel('Porcentaje', { exact: true }).fill('20')
  await page.getByLabel('Compra mínima').fill('100')
  await expect(page.getByRole('dialog').getByText('Descuenta 20 % en compras desde $100, una vez por cliente.')).toBeVisible()
  await page.getByRole('button', { name: 'Crear cupón' }).click()
  const vale = page.locator('.vale', { hasText: codigo })
  await expect(vale).toContainText('Sin fecha final')
  await sana(page)
  // Sirve en la tienda, y apagado deja de servir.
  const cobra = async () => {
    const productos = await (await request.get('/api/productos?where[slug][equals]=microdosis-relax&depth=0')).json()
    return request.post('/api/tienda/cotizar', { data: { lineas: [{ productoId: productos.docs[0].id, cantidad: 1 }], cupon: codigo, estado: 'Jalisco' } })
  }
  expect(await (await cobra()).text()).toContain(codigo)
  await vale.getByRole('button').click()
  await page.getByRole('switch').uncheck({ force: true })
  await page.getByRole('button', { name: 'Guardar cupón' }).click()
  await expect(vale).toContainText('Apagado')

  await page.goto('/panel/envios')
  await sana(page)
  const tarifa = page.getByLabel('Tarifa general')
  const antes = await tarifa.inputValue()
  await tarifa.fill('')
  await expect(page.getByRole('button', { name: 'Falta la tarifa general' })).toBeVisible()
  await tarifa.fill(String(Number(antes) + 1))
  await page.getByRole('button', { name: 'Guardar tarifas' }).click()
  await expect(page.getByText('Todo guardado')).toBeVisible()
  await page.reload()
  await expect(tarifa).toHaveValue(String(Number(antes) + 1))
  await tarifa.fill(antes)
  await page.getByRole('button', { name: 'Guardar tarifas' }).click()
  await expect(page.getByText('Todo guardado')).toBeVisible()

  await page.goto('/panel/equipo')
  await sana(page)
  await page.getByRole('button', { name: 'Agregar persona' }).click()
  await sana(page)
  await expect(page.getByRole('button', { name: 'Falta el nombre' })).toBeVisible()
  await page.getByRole('button', { name: 'Cancelar' }).click()

  await page.goto('/panel/bitacora?de=cupones')
  await sana(page)
  await expect(page.locator('.dia li').first()).toContainText(codigo)
})

test('las páginas se piden una vez, el panel nombra sus archivos desde el principio y sin cuenta no sale nada de adentro', async ({ page, request }) => {
  for (const ruta of ['/', '/catalogo', '/panel/entrar']) {
    const h = (await request.get(ruta)).headers()
    expect(h['critical-ch'], ruta).toBeUndefined()
    expect(h['content-security-policy'], ruta).toContain("frame-ancestors 'none'")
  }
  const cabeza = (h: string) => h.slice(0, h.indexOf('</head>'))
  for (const ruta of ['/panel', '/panel/pedidos', '/panel/clientes']) {
    const fuera = await (await request.get(ruta, { maxRedirects: 0 })).text()
    expect(fuera, ruta).not.toContain('class="panel"')
    expect(fuera, ruta).not.toContain('"principales"')
  }
  await entrar(page, datos.adminEmail)
  await expect(page.locator('.panel')).toBeVisible()
  for (const ruta of ['/panel', '/panel/pedidos', '/panel/productos', '/panel/clientes', '/panel/cupones', '/panel/envios', '/panel/equipo', '/panel/fotos'])
    expect(cabeza(await (await page.request.get(ruta)).text()), ruta).toMatch(/<script[^>]+\/page-[^>]+>/)
})
