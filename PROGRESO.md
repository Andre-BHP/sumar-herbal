# Progreso de Sumar Herbal 2.0

Plan: [`PLAN_SUMAR_HERBAL.md`](PLAN_SUMAR_HERBAL.md). Repositorio: `Andre-BHP/sumar-herbal` (privado).

## Fases

- [x] **S0** Repositorio, copia del backend y de las fotos, inventario en `datos/productos.csv`
- [x] **S1** Backend: PostgreSQL, seguridad, pagos (código listo; prueba en sandbox pendiente de credenciales), stock apartado, envío, correos y pruebas
- [ ] **S2** Fotos uniformes y láminas
- [ ] **S3** `DESIGN.md` y wireframes
- [ ] **S4** Inicio, catálogo y producto
- [ ] **S5** Carrito, checkout y cuenta
- [ ] **S6** Administración, legales, SEO, PWA y auditorías
- [ ] **S7** Despliegue a producción
- [ ] **S8** Momentos firma y pulido
- [ ] **S9** Arma tu kit, guía de bienestar, chat y 404

## Última subida

S1, 2026-11-17.

## Qué sigue

S2: fotos uniformes y láminas.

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
