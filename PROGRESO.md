# Progreso de Sumar Herbal 2.0

Plan: [`PLAN_SUMAR_HERBAL.md`](PLAN_SUMAR_HERBAL.md). Repositorio: `Andre-BHP/sumar-herbal` (privado).

## Fases

- [x] **S0** Repositorio, copia del backend y de las fotos, inventario en `datos/productos.csv`
- [x] **S1** Backend: PostgreSQL, seguridad, pagos (código listo; prueba en sandbox pendiente de credenciales), stock apartado, envío, correos y pruebas
- [x] **S2** Fotos uniformes (29 productos en AVIF y WebP, 3 tamaños) y láminas botánicas propias en SVG
- [x] **S3** `DESIGN.md` y wireframes en `docs/wireframes/`
- [x] **S4** Inicio, catálogo y producto (Angular 22, prerender de 30 rutas)
- [x] **S5** Carrito, checkout con PayPal y Google Pay (Stripe), confirmación, rastreo y cuenta. Probado de punta a punta con pago simulado local; falta sandbox real (credenciales)
- [ ] **S6** Administración, legales, SEO, PWA y auditorías
- [ ] **S7** Despliegue a producción
- [ ] **S8** Momentos firma y pulido
- [ ] **S9** Arma tu kit, guía de bienestar, chat y 404

## Última subida

S5, 2026-11-18.

## Qué sigue

S6: administración, legales, SEO, PWA, Lighthouse y más pruebas de recorrido.

## Bloqueos y pendientes de André

1. **Revisar `datos/productos.csv`.** Solo 28 productos tenían datos en el sitio anterior (el catálogo decía 49). Faltan precios de la crema de 500 g, presentaciones e ingredientes de todos, y los 20 productos que no aparecen (filas `FALTANTE`). Las descripciones propuestas ya están escritas como apoyo al bienestar.
2. **Seguridad del repositorio anterior.** `Andre-BHP/sumar-herbal-backend` es público y contiene una ruta `/api/admin/setup` con tu correo y una contraseña de administrador fija, y un `JWT_SECRET` de ejemplo. Si esa contraseña o ese secreto se usan en algún lado, cámbialos. En el repositorio nuevo la ruta se quitó y el secreto ya no tiene valor por defecto.

3. **Cuentas de pago en modo de prueba.** Para probar de punta a punta en sandbox hacen falta (las creas tú; yo no creo cuentas ni escribo llaves):
   - PayPal Developer: una app *REST* en sandbox. Copia `Client ID`, `Secret` y, al crear el webhook, el `Webhook ID` en `backend/.env`.
   - Stripe en modo de prueba: llave publicable, llave secreta y el *signing secret* del webhook.
   - Al abrir ambas cuentas, declara que vendes productos con CBD y pide confirmación por escrito (ver `docs/adr/0001-google-pay-con-stripe.md`).
4. **Envíos:** costo y envío gratis desde qué monto. Por ahora: $120 fijo, sin envío gratis (se cambia en la administración).

## Decisiones

- [ADR 0001](docs/adr/0001-google-pay-con-stripe.md): PayPal no ofrece Google Pay a cuentas de México; Google Pay va con Stripe (ruta B) y PayPal con Orders v2.

## Capturas

| Fase | 360 px | 1440 px |
|---|---|---|
| S3 wireframes | [ver](capturas/s3/wireframes-360.png) | [ver](capturas/s3/wireframes-1440.png) |
| S4 inicio | [ver](capturas/s4/inicio-360.png) | [ver](capturas/s4/inicio-1440.png) |
| S4 catálogo | [ver](capturas/s4/catalogo-360.png) | [ver](capturas/s4/catalogo-1440.png) |
| S5 bolsa | [ver](capturas/s5/bolsa-360.png) | [ver](capturas/s5/bolsa-1440.png) |
| S5 checkout datos | [ver](capturas/s5/checkout-datos-360.png) | [ver](capturas/s5/checkout-datos-1440.png) |
| S5 checkout pago | [ver](capturas/s5/checkout-pago-360.png) | [ver](capturas/s5/checkout-pago-1440.png) |
| S5 confirmación | [ver](capturas/s5/confirmacion-360.png) | [ver](capturas/s5/confirmacion-1440.png) |
| S4 producto | [ver](capturas/s4/producto-microdosis-relax-360.png) | [ver](capturas/s4/producto-microdosis-relax-1440.png) |

## Notas de S5

- Checkout en 3 pasos (datos, envío, pago), compra como invitado, apartado de 15 minutos visible.
- PayPal con los botones del JS SDK; Google Pay y tarjeta con el Express Checkout Element y el Payment Element de Stripe. El navegador solo manda el folio.
- `PAGOS_SIMULADOS=1` (solo desarrollo; el backend se niega a arrancar con eso en producción) permite probar el recorrido completo sin credenciales.
- Pruebas de recorrido con Playwright sobre Edge (`npm run e2e`): compra y pago, rastreo, cuenta nueva y axe en 6 páginas, a 1440 y 360 px. 18 en verde.

## Notas de S2 a S4

- `fotos/procesar_fotos.py` quita fondos opacos y pedestales de madera, centra en 4:5 con la misma altura y sombra, y exporta AVIF y WebP a 360, 720 y 1080 px.
- Fotos que conviene repetir con el guion de la sección 4 del plan: las dos cremas (fondo gris mal recortado), Revitalizador (queda una hoja), Cannabidiol 1000 mg y todas las microdosis rojas (luz dura y reflejo).
- Las láminas son SVG dibujados para Sumar, no descargados. Usar láminas de la Biodiversity Heritage Library queda pendiente de tu visto bueno.
- Frontend: Angular 22 con signals, salida estática para Cloudflare Pages; inicio, catálogo y las 28 fichas se prerenderizan contra la API al compilar. Fuentes autoalojadas (Fraunces, Inter Tight, Geist Mono).
- Sin desborde horizontal a 360 px en las tres páginas (medido con Playwright sobre Edge).

## Notas de S1

- Backend reescrito sobre la misma arquitectura hexagonal: mapeo imperativo de SQLAlchemy, unidad de trabajo con transacciones, dinero en centavos, Alembic.
- Seguridad: bcrypt (antes SHA-256 sin sal), `JWT_SECRET` obligatorio de 32+ caracteres, rol revisado en la base en cada ruta de administración, límite de 5 intentos de inicio de sesión por 15 minutos, CORS solo a los orígenes de `CORS_ORIGENES`, encabezados de seguridad, `/docs` apagado en producción.
- Pagos: totales recalculados en el servidor, stock apartado 15 minutos con barrido cada minuto, captura idempotente, verificación de monto y moneda, webhooks con firma y sin duplicados.
- Correos: pago confirmado (sirve de recibo) y pedido enviado con guía; aviso a la tienda por cada pago, reembolso o pago sin stock.
- 30 pruebas de pytest en verde.
- El chat por WebSocket no se monta hasta S9.

## Notas de S0

- Originales sin tocar: `~\sumar-herbal-backend-py`, `~\sumar-herbal-p4` y `Downloads\P3_BlueGreen_Sumar`.
- No se copiaron `venv`, `.env`, la base SQLite, el zip ni `__pycache__`.
- Las 30 fotos originales (29 de producto y el logo) están en `fotos/originales/`.
- S0 no tiene interfaz, así que no hay capturas a 360 y 1440 px.
