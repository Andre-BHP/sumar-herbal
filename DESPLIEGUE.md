# Despliegue de Sumar Herbal (tienda y panel)

Guía para cuando André dé la orden. **No se ha desplegado nada.** GitHub Pages solo publica la
muestra de diseño (`muestras/`); la tienda real es la app de `web/`. Este documento no lleva
secretos: los valores van en el panel de Railway, nunca en el repositorio.

## Qué se despliega

Una sola app Next.js 16 con Payload 3 (tienda, API y panel en `/admin`) y una base PostgreSQL.

| Pieza | Dónde | Nota |
|---|---|---|
| App `web/` | Railway (servicio Node) | `npm run build` y `npm start`, Node 24.22.3 o más |
| PostgreSQL 16 o más | Railway (plugin PostgreSQL) | Base en UTF-8 (Railway la crea así) |
| Fotos | Cloudflare R2 | Opcional; sin R2 se guardan en el disco del servicio y se pierden al redesplegar |
| Correos | Resend | Sin llave, los correos solo se escriben en la consola |
| Dominio | Cloudflare DNS | Por ejemplo `sumarherbal.mx`, a nombre de la dueña |

## Pasos

1. **Crear la base** en Railway y copiar su `DATABASE_URL` al servicio de la app.
2. **Variables del servicio** (panel de Railway, pestaña Variables). Lista completa en `web/.env.example`:
   - `APP_ENTORNO=produccion`
   - `PAYLOAD_SECRET`: 48 caracteres aleatorios, nuevos, que no estén en ningún otro lado.
   - `NEXT_PUBLIC_URL_SITIO`: la URL pública con `https://`.
   - `PAGOS_SIMULADOS=0`. La app se niega a arrancar si vale 1 en producción.
   - PayPal: `PAYPAL_MODO` (`sandbox` primero, `live` al final), `PAYPAL_CLIENT_ID`, `PAYPAL_SECRET`, `PAYPAL_WEBHOOK_ID`.
   - Stripe: `NEXT_PUBLIC_STRIPE_LLAVE_PUBLICABLE`, `STRIPE_LLAVE_SECRETA`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_OXXO`.
   - Correo: `RESEND_API_KEY`, `CORREO_REMITENTE` (de un dominio verificado en Resend), `CORREO_TIENDA` (recibe el aviso de cada venta).
   - R2 (opcional): `S3_BUCKET`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`.
   - No poner `ADMIN_PRUEBA_CLAVE`: es solo para la base local.
3. **Migraciones.** En desarrollo Payload sincroniza el esquema solo (`push`); en producción no.
   Antes del primer despliegue, en local y con la base de desarrollo al día:
   ```
   npm run payload migrate:create inicial
   ```
   Se sube la carpeta `web/src/migraciones/`. En Railway, el comando de arranque queda:
   `npm run payload migrate && npm start`. Cada cambio de colecciones lleva su migración nueva.
4. **Primer usuario.** Al abrir `/admin` por primera vez, Payload pide crear la primera cuenta:
   esa es la de administración. Las de ventas y almacén se crean después desde Personal.
5. **Productos.** `npm run cargar` con la `DATABASE_URL` de producción carga `datos/productos.csv`.
   Lo marcado POR CONFIRMAR en el CSV se queda así hasta que la dueña lo confirme.
6. **Webhooks** (las URLs deben ser las públicas):
   - PayPal (developer.paypal.com, la app REST): `https://<dominio>/api/tienda/paypal/webhook`,
     eventos `PAYMENT.CAPTURE.COMPLETED`, `.DENIED`, `.DECLINED`, `.REFUNDED` y `.REVERSED`.
     El id del webhook va en `PAYPAL_WEBHOOK_ID`; la firma se verifica con la API de PayPal.
   - Stripe (dashboard, Developers, Webhooks): `https://<dominio>/api/tienda/stripe/webhook`,
     eventos `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`.
     El *signing secret* va en `STRIPE_WEBHOOK_SECRET`.
   - Los dos son idempotentes: un evento repetido no cambia nada (tabla Eventos de webhook).
7. **Google Pay** se activa en Stripe (Settings, Payment methods) y registrando el dominio en
   Stripe. PayPal no ofrece Google Pay a cuentas de México (ADR 0001).
8. **Prueba de humo** con sandbox y modo de prueba: un pedido con PayPal, otro con tarjeta de
   prueba de Stripe, revisar los correos, cambiar estados desde el panel y exportar a Excel.
   Los registros `[PayPal]` y `[Stripe]` aparecen en los logs de Railway.
9. **Pasar a real:** `PAYPAL_MODO=live` y llaves *live* de Stripe solo cuando André lo ordene.

## Roles del panel

La matriz vive en `web/src/payload/permisos.ts` y se revisa en el servidor; no se cambia desde
el panel.

| Sección | Administración | Ventas | Almacén |
|---|---|---|---|
| Tablero | Ver | Ver | Ver |
| Pedidos | Ver, cambiar estado, exportar | Ver, cambiar estado, exportar | Ver; solo Preparando, Enviado y Entregado |
| Pagos | Ver | Ver | No |
| Productos y fotos | Todo | Ver | Crear y editar (no borrar) |
| Cupones | Todo | Crear y editar | No |
| Envío y zonas | Editar | Ver | Ver |
| Clientes | Ver, exportar | Ver | No |
| Personal y roles | Todo | No | No |
| Bitácora | Ver | No | No |

- Nadie marca un pedido como pagado a mano: solo PayPal o Stripe.
- Para marcar Enviado hacen falta paquetería y guía.
- Cancelar un pedido pendiente o reembolsar antes de enviar devuelve las existencias; cancelar devuelve el uso del cupón.
- La bitácora guarda quién, qué, cuándo, desde qué IP y el antes y después de cada campo, en la misma transacción que el cambio.

## Seguridad que ya trae

- Sesión de Payload en cookie HTTP-only que expira a las 8 horas. Bloqueo de 15 minutos tras 5 intentos fallidos.
- Totales recalculados en el servidor; el navegador solo manda ids y cantidades.
- Existencias y cupones se apartan con SQL atómico (`UPDATE ... WHERE stock >= n`) dentro de transacciones.
- Límite de peticiones por IP en cotizar, pedido, pagos y buscar; en rastrear solo cuentan las búsquedas fallidas (para que la página del pedido pueda esperar el pago). La IP sale de `X-Real-IP` o de la última entrada de `X-Forwarded-For`. Es en memoria: con más de una instancia en Railway hay que moverlo a la base o a Redis.
- Excel sin fórmulas inyectables; la hoja de clientes no lleva teléfono ni dirección.

## Pruebas antes de cada despliegue

```
npm run test:unit
npm run test:int
npm run build
npm run test:e2e
```

Las de integración levantan su propio PostgreSQL embebido (puerto 54330). Las e2e necesitan la
base local (`npm run pg`), la app compilada en el puerto 3000 con `PAGOS_SIMULADOS=1` y las cuentas
de prueba (`npm run admin:prueba`, usa `ADMIN_PRUEBA_CLAVE` del `.env` local).
