// Capturas del checkout y la confirmación a 360 y 1440 px (requiere PAGOS_SIMULADOS=1).
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const destino = process.argv[2] ?? '../capturas/s5';
mkdirSync(destino, { recursive: true });
const b = await chromium.launch({ channel: 'msedge' });
for (const w of [360, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: w === 360 ? 780 : 900 }, reducedMotion: 'reduce' });
  await p.goto('http://localhost:4200/producto/aromazen-lavanda-cbd');
  await p.getByRole('button', { name: 'Agregar a la bolsa' }).click();
  await p.goto('http://localhost:4200/producto/microdosis-relax');
  await p.getByRole('button', { name: 'Agregar a la bolsa' }).click();
  await p.getByRole('button', { name: /Abrir bolsa/ }).click();
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${destino}/bolsa-${w}.png` });
  await p.getByRole('button', { name: 'Continuar al pago' }).click();
  await p.getByText('Total', { exact: true }).waitFor();
  await p.screenshot({ path: `${destino}/checkout-datos-${w}.png`, fullPage: true });
  await p.getByLabel('Nombre completo').fill('Ana Pérez');
  await p.getByLabel('Correo').fill(`captura${w}@ejemplo.mx`);
  await p.getByLabel('Teléfono (10 dígitos)').fill('3312345678');
  await p.getByRole('button', { name: 'Continuar al envío' }).click();
  await p.getByLabel('Calle y número').fill('Av. Patria 100');
  await p.getByLabel('Colonia').fill('Centro');
  await p.getByLabel('Código postal').fill('45100');
  await p.getByRole('button', { name: 'Continuar al pago' }).click();
  await p.locator('[data-prueba="pagar-simulado"]').waitFor();
  await p.screenshot({ path: `${destino}/checkout-pago-${w}.png`, fullPage: true });
  await p.locator('[data-prueba="pagar-simulado"]').click();
  await p.waitForURL('**/pedido/SH-*');
  await p.getByRole('heading', { level: 1, name: /pago llegó/ }).waitFor();
  await p.screenshot({ path: `${destino}/confirmacion-${w}.png`, fullPage: true });
  console.log(`capturas ${w}px listas`);
  await p.close();
}
await b.close();
