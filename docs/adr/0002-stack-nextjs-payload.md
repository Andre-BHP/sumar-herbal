# ADR 0002: una sola app con Next.js y Payload CMS

Fecha: 2026-11-18. Estado: aceptada. Reemplaza el stack de S1 a S6 (FastAPI y Angular), que pasa a `legado/`.

## Contexto

André autorizó cambiar todo el stack para que quede lo mejor posible (sección 5 del plan). El objetivo es un solo código y un solo despliegue, y que la dueña de la tienda edite productos, existencias, fotos, pedidos y envíos sin programador.

## Versiones verificadas (npm y documentación oficial, 2026-11-18)

| Paquete | Versión estable | Nota |
|---|---|---|
| `next` | 16.4.6 | App Router |
| `payload`, `@payloadcms/next`, `@payloadcms/db-postgres`, `@payloadcms/storage-s3` | 3.94.0 | `@payloadcms/next` 3.94 acepta `next >=16.4.5 <17` |
| `react`, `react-dom` | 19.3.1 | |
| Node | 24.22.3 o más | Lo exige `payload` 3.94 (`engines`) |
| `stripe` / `@stripe/react-stripe-js` | 23.2.0 / 7.1.0 | Express Checkout Element |
| `resend` | 6.39.0 | Correos |
| `vitest` | 5.1.1 | Pruebas de reglas |

## Plugin de ecommerce de Payload

`@payloadcms/plugin-ecommerce` 3.94.0 trae productos, variantes, carritos, órdenes, transacciones y direcciones, y acepta invitados. Pero, según su documentación ([payloadcms.com/docs/ecommerce/overview](https://payloadcms.com/docs/ecommerce/overview)):

- está **en beta** ("may have breaking changes in future releases");
- solo trae adaptador de **Stripe**; PayPal habría que escribirlo;
- **no** documenta apartado de existencias ni cuándo se descuentan;
- **no** maneja envío ni impuestos.

**Decisión:** colecciones propias (`productos`, `medios`, `pedidos`, `pagos`, `eventos-webhook`, `usuarios` y el global `envio`). Las reglas de S1 se portan a TypeScript en `src/comercio/`, con la misma arquitectura de puertos: el núcleo no depende de Payload y se prueba con un almacén en memoria; un adaptador con la API local de Payload y SQL atómico lo conecta a PostgreSQL.

## Decisiones

| Tema | Decisión |
|---|---|
| App | Next.js 16 con Payload 3 en la misma app (`web/`). Panel en `/admin`, API REST de Payload en `/api`, rutas de la tienda en `/api/tienda/*` |
| Base de datos | PostgreSQL con `@payloadcms/db-postgres` y sus migraciones. En desarrollo y pruebas, PostgreSQL embebido (`embedded-postgres`) porque no hay Docker en la máquina |
| Existencias | Se apartan con `UPDATE ... SET stock = stock - n WHERE stock >= n` dentro de la transacción del pedido; 15 minutos; barrido de vencidos |
| Pagos | ADR 0001 sin cambios: Stripe (Express Checkout Element: Google Pay, Apple Pay, tarjeta y OXXO si se habilita) y PayPal Orders v2, ambos con webhook verificado y procesamiento idempotente |
| Búsqueda | `pg_trgm` con índice GIN sobre nombre, línea y objetivo |
| Sesiones | Autenticación de Payload con cookie HTTP-only (más segura que el token en `localStorage` del legado) |
| Fotos | Colección `medios` con tamaños 360, 720 y 1080 en WebP; en producción, Cloudflare R2 con el adaptador S3 |
| Correos | Resend con plantillas de React Email; sin llave, se registran en consola |
| Errores | Sentry, activo solo si hay `SENTRY_DSN` |
| Pruebas | Vitest (reglas portadas de S1) y Playwright con axe (recorridos) |
| Hospedaje | Railway (app y PostgreSQL) y Cloudflare R2 |

## Se conserva

`datos/productos.csv`, las fotos de S2, la ADR 0001 y `venta_en_linea`, `DESIGN.md`, y las reglas y casos de prueba de S1. El chat se sustituye por botones de WhatsApp.

## Consecuencias

- La administración hecha a mano de S6 se reemplaza por el panel de Payload.
- La ficha de producto se renderiza en el servidor con revalidación al editar: precio y existencias al día sin volver a publicar.
- Hace falta Node 24.22.3 o más en local y en Railway.
