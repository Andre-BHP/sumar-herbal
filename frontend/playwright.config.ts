import { defineConfig } from '@playwright/test';

/**
 * Pruebas de recorrido. Requieren el backend en :8000 con PAGOS_SIMULADOS=1 y el sitio
 * compilado servido en :4200 (npm run e2e:servir). Usan el Edge instalado en el sistema.
 */
export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/preparar.ts',
  testMatch: /.*\.spec\.ts/,
  timeout: 60_000,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4200', channel: 'msedge', locale: 'es-MX', trace: 'retain-on-failure' },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'movil', use: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true } },
  ],
});
