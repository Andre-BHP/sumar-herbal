# Plan del backend y del panel (2026-12-11)

Stack: el de `PLAN_SUMAR_HERBAL.md` sección 5 y ADR 0002. **No cambia:** Next.js 16 con Payload 3.94 y PostgreSQL en `web/`, en TypeScript. Payload ya da usuarios con JWT, panel de administración con tema claro y oscuro, subida de imágenes, API REST y transacciones. Pasarlo a Express y MySQL repetiría lo que ya funciona.

Dos diferencias con lo pedido, y por qué:

- **Correos con Resend** (ya instalado y con plantilla de la marca), no nodemailer. Sin llave, cada correo se escribe en consola con su asunto y destinatario. Cambiar a SMTP es un adaptador de 30 líneas si André lo prefiere.
- **Permisos en una matriz en código** (`web/src/payload/permisos.ts`), no en tablas `rol/permiso/rol_permiso`. Son tres roles de personal fijos; en código se prueban y no se pueden romper desde el panel.

## Inventario

| Área | Ya existe (commit ceaadd4) | Falta |
|---|---|---|
| Frente | Next.js: inicio, catálogo, ficha, carrito, checkout, cuenta, rastreo, legales. Muestra D en Pages (solo demostración). | Selector de presentaciones en la ficha, cupón y zona de envío en el checkout, direcciones guardadas. |
| Base de datos | PostgreSQL (embebido en desarrollo, `npm run pg`). Colecciones: productos, medios, pedidos, pagos, usuarios, eventos-webhook; global envío. Búsqueda con pg_trgm. | Cupones, bitácora, historial de estados, variantes, zonas de envío, direcciones. |
| Catálogo | Precio y existencias en la base; el frente ya no los tiene fijos. Carga desde `datos/productos.csv` (`npm run cargar`). | Variantes (presentaciones) con precio y existencias propias. |
| Pedidos | Folio, apartado de existencias por 15 min con SQL atómico, estados pendiente, pagada, enviada, entregada, cancelada. | Estados preparando y reembolsado, nombres en masculino (pedido), historial de cambios con quién y cuándo. |
| Clientes | Cuenta opcional, compra como invitado, rastreo con folio y correo, «mis pedidos». | Libreta de direcciones. |
| Pagos | PayPal Orders v2 y Stripe (Google Pay) con totales recalculados, webhooks verificados, eventos idempotentes, logs `[PayPal]` y `[Stripe]`, PayPal simulado para desarrollo. | Stripe simulado para probar sin llaves; reembolso refleja el estado nuevo. |
| Envíos | Costo fijo y envío gratis desde un monto. | Zonas por estado de la República, configurables en el panel. |
| Cupones | No hay. | Porcentaje, monto fijo o envío gratis; vigencia, mínimo de compra, usos máximos (con SQL atómico). |
| Correos | Pago confirmado y pedido enviado. | Preparando, entregado, cancelado y reembolsado. |
| Seguridad | JWT de Payload con cookie, 5 intentos de inicio de sesión, validación con zod, errores traducidos, transacciones. | Roles admin, ventas y almacén con permisos; bitácora; límite de peticiones en `/api/tienda`; renovación del token. |
| Panel | Panel de Payload con productos, pedidos y envío. | Tablero (ventas por día y semana, pedidos por estado, poco stock, más vendidos), comprobante imprimible, exportar a Excel, cupones, zonas, bitácora, usuarios y roles, colores de la marca. |
| Pruebas | 22 unitarias y 7 de integración en verde; recorridos de Playwright (4 fallaban el 19 de noviembre). | Cupones, zonas, variantes, estados, permisos y webhooks; recorridos de comprador (invitado y con cuenta, PayPal y Stripe) y del panel, con capturas. |

## Cartas del panel (Gambit, `mano-erp`)

dis-064 (jerarquía en bloques antes del detalle), dis-006 (un solo acento), dis-040 (bento con un indicador protagonista), dis-051 (un solo botón sólido por vista), dis-039 (folios, fechas y cantidades en cifras tabulares), dis-069 (cifras que cuentan una vez), dis-025 (carga con progreso real). Pruebas de seguridad según des-002 (cambiar el id no devuelve datos ajenos).

## Orden

1. **Estados e historial**: siete estados, transiciones, historial, correos por cambio.
2. **Cupones y envío por zona** en el núcleo (puro, con pruebas) y en Payload.
3. **Variantes y direcciones**.
4. **Roles, permisos, bitácora y límite de peticiones**.
5. **Panel**: tablero, comprobante, Excel, tema de la marca.
6. **Pruebas**: unitarias, integración y recorridos con capturas.
7. **`DESPLIEGUE.md`** sin secretos. El backend no se despliega hasta que André lo ordene.

Cada etapa lleva su commit y push normal.

## Lo que pone André

- Llaves de PayPal sandbox, Stripe de prueba y Resend en `web/.env` (marcadores en `web/.env.example`).
- Datos de producto marcados POR CONFIRMAR en `datos/productos.csv`: presentaciones, ingredientes, 20 productos faltantes y el precio de la crema de 500 g.
- Costos de envío por zona y desde qué monto es gratis.
- Correo de la tienda para avisos y el dominio.
