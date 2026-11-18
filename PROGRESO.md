# Progreso de Sumar Herbal 2.0

Plan: [`PLAN_SUMAR_HERBAL.md`](PLAN_SUMAR_HERBAL.md). Repositorio: `Andre-BHP/sumar-herbal` (privado).

## Fases

- [x] **S0** Repositorio, copia del backend y de las fotos, inventario en `datos/productos.csv`
- [ ] **S1** Backend: PostgreSQL, seguridad, pagos en sandbox, stock apartado, envío, correos y pruebas
- [ ] **S2** Fotos uniformes y láminas
- [ ] **S3** `DESIGN.md` y wireframes
- [ ] **S4** Inicio, catálogo y producto
- [ ] **S5** Carrito, checkout y cuenta
- [ ] **S6** Administración, legales, SEO, PWA y auditorías
- [ ] **S7** Despliegue a producción
- [ ] **S8** Momentos firma y pulido
- [ ] **S9** Arma tu kit, guía de bienestar, chat y 404

## Última subida

S0, 2026-11-17.

## Qué sigue

S1: verificar Google Pay con PayPal para México, registrar la decisión en `docs/adr/` y endurecer el backend.

## Bloqueos y pendientes de André

1. **Revisar `datos/productos.csv`.** Solo 28 productos tenían datos en el sitio anterior (el catálogo decía 49). Faltan precios de la crema de 500 g, presentaciones e ingredientes de todos, y los 20 productos que no aparecen (filas `FALTANTE`). Las descripciones propuestas ya están escritas como apoyo al bienestar.
2. **Seguridad del repositorio anterior.** `Andre-BHP/sumar-herbal-backend` es público y contiene una ruta `/api/admin/setup` con tu correo y una contraseña de administrador fija, y un `JWT_SECRET` de ejemplo. Si esa contraseña o ese secreto se usan en algún lado, cámbialos. En el repositorio nuevo la ruta se quitó y el secreto ya no tiene valor por defecto.

## Notas de S0

- Originales sin tocar: `~\sumar-herbal-backend-py`, `~\sumar-herbal-p4` y `Downloads\P3_BlueGreen_Sumar`.
- No se copiaron `venv`, `.env`, la base SQLite, el zip ni `__pycache__`.
- Las 30 fotos originales (29 de producto y el logo) están en `fotos/originales/`.
- S0 no tiene interfaz, así que no hay capturas a 360 y 1440 px.
