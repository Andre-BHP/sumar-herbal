import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import datos from './datos-prueba.json' with { type: 'json' };

test('administrar: pedido pagado se marca enviado y el cliente lo ve', async ({ page, request }) => {
  // Pedido pagado por la API (pago simulado), como lo haría un cliente.
  const email = `cliente+${Date.now()}@ejemplo.mx`;
  const api = 'http://localhost:8000';
  const pedido = await (await request.post(`${api}/api/checkout/pedido`, { data: {
    lineas: [{ producto_id: 3, cantidad: 1 }],
    cliente: { nombre: 'Cliente Admin', email, telefono: '3312345678' },
    envio: { calle: 'Calle 1', colonia: 'Centro', ciudad: 'Zapopan', estado: 'Jalisco', cp: '45100' },
  } })).json();
  const { id } = await (await request.post(`${api}/api/pagos/paypal/orden`, { data: { folio: pedido.folio } })).json();
  expect((await request.post(`${api}/api/pagos/paypal/orden/${id}/capturar`)).ok()).toBeTruthy();

  await page.goto('/cuenta');
  await page.getByLabel('Correo').fill(datos.admin_email);
  await page.getByLabel('Contraseña').fill(datos.admin_password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/admin/);

  const tarjeta = page.locator('li.pedido', { hasText: pedido.folio });
  await expect(tarjeta).toBeVisible();
  await tarjeta.getByLabel('Paquetería').fill('Estafeta');
  await tarjeta.getByLabel('Número de guía').fill('123456789');
  await tarjeta.getByRole('button', { name: 'Marcar enviado' }).click();
  await expect(page.getByRole('status')).toContainText('marcado como enviado');

  const r = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']);
  expect((await r.analyze()).violations.map((v) => v.id)).toEqual([]);

  await page.getByRole('tab', { name: 'Productos e inventario' }).click();
  await expect(page.getByRole('table')).toContainText('Microdosis Relax');
  await page.getByRole('tab', { name: 'Reporte de ventas' }).click();
  await expect(page.getByText('Pedidos pagados')).toBeVisible();

  await page.goto('/rastrear');
  await page.getByLabel('Folio').fill(pedido.folio);
  await page.getByLabel('Correo').fill(email);
  await page.getByRole('button', { name: 'Buscar pedido' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('va en camino');
  await expect(page.getByText('123456789')).toBeVisible();
});

test('sin sesión de administración, /admin manda a entrar', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/cuenta/);
});
