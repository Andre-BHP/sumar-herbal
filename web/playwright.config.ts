import { defineConfig } from '@playwright/test'

/**
 * Pruebas de recorrido. Requieren PostgreSQL local (npm run pg), la app compilada en :3000
 * (npm run build && npm start) con PAGOS_SIMULADOS=1, y la cuenta de prueba (npm run admin:prueba).
 * Usan el Edge instalado en el sistema.
 */
const SITIO = process.env.NEXT_PUBLIC_URL_SITIO ?? 'http://localhost:3000'

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/preparar.ts',
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  // Payload solo acepta la cookie de sesión con Origin propio (CSRF); el navegador lo manda solo,
  // el cliente de API de Playwright no.
  use: { baseURL: SITIO, channel: 'msedge', locale: 'es-MX', trace: 'retain-on-failure', extraHTTPHeaders: { Origin: SITIO } },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'movil', use: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } },
  ],
})
