# Despliegue (S7)

Orden: backend primero (el frontend necesita la API viva para prerenderizar las fichas), después frontend, después dominio y pagos *live*.

## 1. Backend y PostgreSQL en Railway

1. Nuevo proyecto en Railway desde el repositorio `Andre-BHP/sumar-herbal`, servicio con **raíz `backend/`** (usa `backend/railway.toml`).
2. Agregar un servicio PostgreSQL. En el backend, `DATABASE_URL` = referencia a la URL de PostgreSQL.
3. Montar un **volumen** en `/data/media` y poner `CARPETA_MEDIA=/data/media` (fotos subidas desde la administración).
4. Variables (en el panel, nunca en el repositorio):

| Variable | Valor |
|---|---|
| `ENTORNO` | `produccion` |
| `JWT_SECRET` | cadena aleatoria de 48+ caracteres |
| `CORS_ORIGENES` | `https://sumarherbal.mx,https://www.sumarherbal.mx` |
| `URL_SITIO` | `https://sumarherbal.mx` |
| `URL_API` | `https://api.sumarherbal.mx` |
| `PAYPAL_MODO` | `sandbox` primero; `live` al final |
| `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `PAYPAL_WEBHOOK_ID` | del panel de PayPal |
| `STRIPE_LLAVE_PUBLICABLE`, `STRIPE_LLAVE_SECRETA`, `STRIPE_WEBHOOK_SECRET` | del panel de Stripe |
| `SMTP_HOST`, `SMTP_PUERTO`, `SMTP_USUARIO`, `SMTP_PASSWORD`, `CORREO_REMITENTE`, `CORREO_TIENDA` | del correo de envíos |

`PAGOS_SIMULADOS` no se define: el backend no arranca en producción si vale 1.

5. Tras el primer despliegue, en la terminal de Railway:
   ```bash
   python -m scripts.cargar_productos ../datos/productos.csv
   python -m scripts.crear_admin correo-de-la-tienda@ejemplo.com "Susana"
   ```
6. Dominio personalizado `api.sumarherbal.mx` apuntando al servicio.
7. Respaldo diario: activar *Backups* del servicio PostgreSQL.

## 2. Webhooks

- PayPal: `https://api.sumarherbal.mx/api/pagos/paypal/webhook` con `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.DENIED`, `PAYMENT.CAPTURE.REFUNDED`, `PAYMENT.CAPTURE.REVERSED`.
- Stripe: `https://api.sumarherbal.mx/api/pagos/stripe/webhook` con `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`.
- Stripe, Google Pay: registrar `sumarherbal.mx` y `www.sumarherbal.mx` en *Payment method domains*.

## 3. Frontend en Cloudflare Pages

| Ajuste | Valor |
|---|---|
| Repositorio | `Andre-BHP/sumar-herbal` |
| Directorio raíz | `frontend` |
| Comando | `npm ci && npm run build` |
| Salida | `dist/sumar-web/browser` |
| Node | 22 o más (`NODE_VERSION=24`) |

`npm run build` usa la configuración de producción (`API_URL=https://api.sumarherbal.mx`, `SITIO_URL=https://sumarherbal.mx`, en `angular.json`) y genera `sitemap.xml`. `public/_redirects` manda las rutas del navegador a `index.csr.html`; `public/_headers` pone CSP, HSTS y caché.

Cuando se cambia un producto en la administración, la ficha pública prerenderizada se actualiza al volver a publicar: en Cloudflare Pages, crear un *Deploy hook* y llamarlo después de editar productos (o publicar a mano).

## 4. Pasar a *live*

1. Comprobar todo en sandbox: compra con PayPal sandbox, con Google Pay de prueba (tarjetas de prueba de Stripe) y webhook de respaldo.
2. En Railway: `PAYPAL_MODO=live` y credenciales *live*; llaves *live* de Stripe y nuevo `STRIPE_WEBHOOK_SECRET`.
3. Compra real de bajo monto con cada método y reembolso desde cada panel. Revisar en los logs `[PayPal]` y `[Stripe]`.

## 5. Pruebas locales antes de cada push

```bash
cd backend && python -m pytest -q
cd backend && PAGOS_SIMULADOS=1 uvicorn main:app --port 8000      # en otra terminal
cd backend && python -m scripts.admin_prueba
cd frontend && npm run build:local && npm run e2e:servir              # en otra terminal
cd frontend && npm run e2e
cd frontend && bash e2e/lighthouse.sh http://localhost:4200 ../capturas/lighthouse
```
