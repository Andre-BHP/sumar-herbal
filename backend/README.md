# Backend de Sumar Herbal

FastAPI con arquitectura hexagonal. PostgreSQL en producción (SQLite en desarrollo y pruebas), migraciones con Alembic.

```
app/
  domain/          entidades, errores y puertos (sin FastAPI ni SQLAlchemy)
  application/     casos de uso: catálogo, checkout, pagos, pedidos, cuentas
  infrastructure/  SQLAlchemy (mapeo imperativo), PayPal, Stripe, correo SMTP, imágenes
  adapters/        rutas HTTP, esquemas, dependencias y contenedor
migraciones/       Alembic
scripts/           cargar_productos.py, crear_admin.py
tests/             pytest con pasarelas falsas
```

## Arrancar en local

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements-dev.txt
copy .env.example .env        # y pon un JWT_SECRET de 32+ caracteres
alembic upgrade head
python -m scripts.cargar_productos ../datos/productos.csv
python -m scripts.crear_admin tu-correo@ejemplo.com "Tu nombre"
uvicorn main:app --reload
```

Documentación interactiva en `http://localhost:8000/docs` (se apaga con `ENTORNO=produccion`).

## Pruebas

```bash
python -m pytest -q
```

## Pagos

Ver `docs/adr/0001-google-pay-con-stripe.md`. El navegador solo manda el folio del pedido; el total sale de la orden guardada.

| Ruta | Qué hace |
|---|---|
| `POST /api/checkout/cotizar` | Recalcula subtotal, envío y total desde la base |
| `POST /api/checkout/pedido` | Crea el pedido y aparta el stock 15 minutos (compra como invitado o con cuenta) |
| `POST /api/pagos/paypal/orden` | Crea la orden de PayPal (`intent: CAPTURE`) con el total del servidor |
| `POST /api/pagos/paypal/orden/{id}/capturar` | Captura, verifica monto y moneda, marca pagada. Idempotente |
| `POST /api/pagos/paypal/webhook` | `PAYMENT.CAPTURE.COMPLETED`, `DENIED`, `REFUNDED`, con verificación de firma |
| `POST /api/pagos/stripe/intento` | PaymentIntent para Google Pay y tarjeta |
| `POST /api/pagos/stripe/webhook` | `payment_intent.succeeded`, `payment_failed`, `charge.refunded`, con firma |

Los logs de PayPal llevan `[PayPal]` y los de Stripe `[Stripe]`.

Webhooks que hay que dar de alta en cada panel:
- PayPal: `https://API/api/pagos/paypal/webhook` con `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.DENIED`, `PAYMENT.CAPTURE.REFUNDED`, `PAYMENT.CAPTURE.REVERSED`. Copiar el *Webhook ID* a `PAYPAL_WEBHOOK_ID`.
- Stripe: `https://API/api/pagos/stripe/webhook` con `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`. Copiar el *signing secret* a `STRIPE_WEBHOOK_SECRET`.

## Despliegue en Railway

`railway.toml` corre `alembic upgrade head` antes de cada despliegue. Las fotos que sube la administración van a `CARPETA_MEDIA`; en Railway hay que montar un volumen en esa ruta para que no se borren.

El límite de intentos de inicio de sesión vive en memoria: funciona con una sola instancia.

## Pendiente

El chat por WebSocket (`app/realtime`, `chat_router.py`) se conserva del sitio anterior pero no está montado. Se rediseña en S9.
