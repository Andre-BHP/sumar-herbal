// Capturas de la administración a 360 y 1440 px con la cuenta de prueba local.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const datos = JSON.parse(readFileSync(new URL('./datos-prueba.json', import.meta.url), 'utf8'));
const destino = process.argv[2] ?? '../capturas/s6';
const b = await chromium.launch({ channel: 'msedge' });
for (const w of [360, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: w === 360 ? 780 : 900 }, reducedMotion: 'reduce' });
  await p.goto('http://localhost:4200/cuenta');
  await p.getByLabel('Correo').fill(datos.admin_email);
  await p.getByLabel('Contraseña').fill(datos.admin_password);
  await p.getByRole('button', { name: 'Entrar' }).click();
  await p.waitForURL('**/admin');
  await p.locator('li.pedido').first().waitFor();
  await p.screenshot({ path: `${destino}/admin-pedidos-${w}.png`, fullPage: false });
  await p.getByRole('tab', { name: 'Productos e inventario' }).click();
  await p.getByRole('table').waitFor();
  await p.screenshot({ path: `${destino}/admin-productos-${w}.png`, fullPage: false });
  await p.getByRole('tab', { name: 'Reporte de ventas' }).click();
  await p.getByText('Pedidos pagados').waitFor();
  await p.screenshot({ path: `${destino}/admin-reporte-${w}.png`, fullPage: true });
  console.log(`admin ${w}px`);
  await p.close();
}
await b.close();
