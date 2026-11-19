# Frontend de Sumar Herbal

Angular 22 standalone con signals, CSS propio (tokens en `src/styles/tokens.css`, explicados en `../DESIGN.md`), salida estática prerenderizada para Cloudflare Pages.

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor de desarrollo en `http://localhost:4200` (API en `:8000`) |
| `npm run build:local` | Compila y prerenderiza contra la API local |
| `npm run build` | Compila para producción contra `https://api.sumarherbal.mx` |
| `npm run e2e:servir` | Sirve `dist/` como Cloudflare (rutas del cliente y brotli) |
| `npm run e2e` | Pruebas de recorrido y axe con Playwright sobre Edge |
| `node e2e/capturar.mjs URL DESTINO /ruta ...` | Capturas a 360 y 1440 px |

Despliegue: `../docs/despliegue.md`.
