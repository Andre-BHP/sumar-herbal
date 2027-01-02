# Sumar Herbal

Tienda en línea de productos naturistas de Sumar Herbal (Zapopan, Jalisco): microdosis, tinturas, cuidado personal, CBD y aromaterapia.

**Ver la tienda:** https://andre-bhp.github.io/sumar-herbal/

**Ver el panel de administración:** https://andre-bhp.github.io/sumar-herbal/panel/ (demostración con datos inventados; no pide cuenta y no guarda nada)

La versión de GitHub Pages es la tienda real compilada como sitio estático: mismo diseño, mismo catálogo y mismos precios. Como Pages no tiene servidor, ahí los pedidos se cierran por WhatsApp (o con un pago de prueba que no cobra, para ver el final de la compra) y el panel de administración se puede recorrer completo con clientes y pedidos inventados: los cambios se ven mientras la página está abierta y se borran al salir. La tienda completa, con cuentas, pagos y panel, corre con el servidor de `web/`.

Avance, mediciones y pendientes: [`PROGRESO.md`](PROGRESO.md). Despliegue: [`DESPLIEGUE.md`](DESPLIEGUE.md). Sistema de diseño: [`DESIGN.md`](DESIGN.md).

## Qué tiene

**Tienda**
- Portada «Contraprueba»: las cinco líneas impresas con plantas y pigmento, cada una con su precio. En cada producto, el frasco se gira en 3D con el dedo o el ratón.
- Catálogo con búsqueda sin acentos y filtros por línea; ficha de producto con descripción, presentación, ingredientes y modo de uso.
- Bolsa, cupones, envío con costo fijo y envío gratis desde cierto monto (editable en el panel).
- Pago con PayPal (Orders v2) y con Stripe (tarjeta, Google Pay, Apple Pay y OXXO). Los totales siempre se recalculan en el servidor y el stock se aparta mientras se paga.
- Cuenta de cliente con pedidos y direcciones; rastreo de pedido por folio y correo.
- Tema claro y oscuro. El cambio es una gota del color del producto que se está viendo.
- Páginas legales, SEO local (datos estructurados, sitemap y robots), PWA y accesibilidad AA.

**Panel de la tienda** (en `/panel`)
- Hoy: qué pedidos esperan, ventas del día, semana y mes, existencias bajas y últimos movimientos. Se atiende sin salir de ahí.
- Pedidos: por preparar, por enviar, enviados y todos; paquetería y guía, comprobante y etiquetas para imprimir.
- Productos con cambio rápido de precio y existencias, ficha completa y fotos que se recortan desde el teléfono.
- Clientes, cupones, tarifas de envío por zona, equipo con roles y bitácora de cambios. Buscador general con Ctrl + K.
- Cada rol (administración, ventas, almacén) ve y hace solo lo suyo; se revisa en el servidor.
- Payload CMS sigue en `/admin` como respaldo técnico, solo para administración.

## Estructura

| Carpeta | Qué contiene |
|---|---|
| `web/` | La aplicación: Next.js 16 con Payload CMS 3 y PostgreSQL, en TypeScript |
| `web/src/app/` | Páginas de la tienda, rutas de la API (`(tienda)/api`), panel y Payload |
| `web/src/sol/` | Diseño de la tienda: portada, impresiones de cada producto, hoja del pedido y estilos |
| `web/src/giro/` | El frasco que se gira en 3D |
| `web/src/patio/` | Portada anterior «El patio», guardada; de aquí salen los frascos 3D |
| `web/src/comercio/` | Reglas de negocio puras: cotización, cupones, envío, estados del pedido |
| `web/src/servicios/` | Catálogo, pagos, correos, exportación a Excel |
| `web/src/demo/` | Piezas que reemplazan al servidor en la versión estática de GitHub Pages |
| `web/scripts/` | Carga de productos, mediciones y armado de la demostración |
| `web/tests/` | Pruebas unitarias, de integración y de recorrido (Playwright) |
| `datos/` | Inventario de productos (`productos.csv`) |
| `fotos/` | Fotos originales de producto y sus versiones procesadas |
| `muestras/` | Muestras de diseño y los programas que generan las impresiones (`muestras/sol2/`) |
| `archivo/muestras/` | Propuestas de diseño A, B y C (no se publican) |
| `capturas/` | Capturas de la tienda publicada, del backend y mediciones de rendimiento |
| `docs/adr/` | Decisiones de arquitectura |
| `legado/` | Versión anterior (FastAPI y Angular), solo de consulta |

## Correr en local

Requisitos: Node 24 y Python 3 con Pillow (solo para regenerar imágenes).

```bash
cd web
npm ci
cp .env.example .env      # llenar los valores; .env nunca va al repositorio
npm run pg                # PostgreSQL local en el puerto 54329 (otra terminal)
npm run cargar            # carga el catálogo
npm run dev               # http://localhost:3000
```

Para usarla sin programar basta un comando: enciende la base, compila solo si algo cambió, abre rápido (sin compilar cada pantalla) y dice la dirección. Los pagos son simulados.

```bash
npm run tienda            # otro puerto: npm run tienda -- 3001
```

La primera vez carga los productos y compila (unos tres minutos); después abre en unos diez segundos. Con la base nueva, la primera cuenta del panel se crea en `/admin`. `Ctrl + C`, o cerrar la ventana, apaga la tienda y la base.

Con `PAGOS_SIMULADOS=1` en `.env` se prueban los pagos sin llaves (solo en desarrollo).

## Pruebas

```bash
npm test                  # unitarias e integración (Vitest)
npm run build && npm start
npm run test:e2e          # recorridos: comprar, pagar, rastrear y administrar (Playwright)
```

Guiones de medición en `web/scripts/medir/` (con la demostración servida por `servir.mjs`): `recorrido.mjs` compra como cliente y revisa consola, enlaces, scroll horizontal y axe; `teclado.mjs` recorre con Tab y revisa el zoom de 200 %; `uso.mjs`, `fps.mjs` y `lighthouse.mjs` miden fluidez y carga.

## GitHub Pages

Cada push a `main` que toca `web/` corre `.github/workflows/pages.yml`, que arma la versión estática con:

```bash
node scripts/demo-pages.mjs ../sitio /sumar-herbal
```

El script copia `web/`, cambia el servidor por las piezas de `web/src/demo/` (catálogo exportado y pedidos guardados en el navegador), compila con `output: 'export'` y deja el sitio en `sitio/`. No usa secretos.

## Pagos y secretos

Las llaves de PayPal, Stripe, Resend y R2 viven solo en `web/.env` en local y en el panel del hosting en producción; `web/.env.example` lleva los nombres sin valores. Primero se prueba en sandbox y después se pasa a modo *live*.

## Herramientas y créditos

- **three.js** (MIT, Copyright © 2010-2026 three.js authors): los frascos en 3D.
- Con licencia MIT: Next.js, React, Payload CMS, ExcelJS, Resend, Stripe, Zod y node-postgres.
- Con licencia Apache 2.0: sharp, React Aria Components y el botón de PayPal (`@paypal/react-paypal-js`).
- **PostgreSQL** (licencia PostgreSQL).
- **Tipografías** con licencia SIL Open Font License 1.1, autoalojadas: Shippori Mincho B1, Sofia Sans y Archivo.
- **iroFactory**, por RemiH06 (MIT): https://github.com/RemiH06/iroFactory. La luz entre hojas del catálogo y del pie toma la idea de `iro-012`. El dibujo y el código son propios.
- **React Bits**, por David Haz (MIT + Commons Clause): https://reactbits.dev. Las curvas de nivel del catálogo (*Topography*), el semitono de los frascos (*Halftone Reveal*) y las letras que se vuelven trazo (*Tech Text*) toman sus ideas y se escribieron desde cero. No se copia ni se redistribuye código de React Bits.
- **Memoires**: el cambio de tema con mancha de tinta se adaptó como una gota de extracto.
- **Fotos de producto**: propiedad de Sumar Herbal. Las etiquetas 3D se redibujaron a partir de ellas, sin frases de salud.
- Desarrollo y pruebas: Vitest, Playwright, axe-core, Lighthouse, Pillow, sharp.

Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.
