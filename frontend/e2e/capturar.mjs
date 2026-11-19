// Capturas de página completa a 360 y 1440 px con el Edge instalado.
// Uso: node e2e/capturar.mjs http://localhost:4200 ../capturas/s4 / /catalogo /producto/microdosis-relax
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [base, destino, ...rutas] = process.argv.slice(2);
mkdirSync(destino, { recursive: true });
const navegador = await chromium.launch({ channel: 'msedge' });
for (const ancho of [360, 1440]) {
  const pagina = await navegador.newPage({ viewport: { width: ancho, height: ancho === 360 ? 780 : 900 }, reducedMotion: 'reduce' });
  for (const ruta of rutas) {
    await pagina.goto(base + ruta, { waitUntil: 'networkidle' });
    await pagina.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
    });
    await pagina.waitForLoadState('networkidle');
    const desborde = await pagina.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const nombre = ruta.replace(/^\//, '').replace(/\//g, '-') || 'inicio';
    await pagina.screenshot({ path: `${destino}/${nombre}-${ancho}.png`, fullPage: true });
    console.log(`${nombre} ${ancho}px desborde horizontal: ${desborde}px`);
  }
  await pagina.close();
}
await navegador.close();
