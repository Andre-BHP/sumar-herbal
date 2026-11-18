# ADR 0001: Google Pay con Stripe (ruta B) y PayPal con Orders v2

Fecha: 2026-11-17. Estado: aceptada.

## Contexto

El plan pide Google Pay y PayPal. La ruta A (Google Pay dentro del JS SDK de PayPal) evitaría una segunda cuenta. Se revisó la documentación oficial de ambos proveedores.

## Lo que dice la documentación

- **PayPal, Google Pay** ([developer.paypal.com/docs/checkout/apm/google-pay](https://developer.paypal.com/docs/checkout/apm/google-pay/)): Google Pay se ofrece en 36 países. **México no está en la lista**, aunque MXN sí aparece entre las monedas. Una cuenta de negocio de México no puede usar la ruta A.
- **Stripe, Google Pay** ([docs.stripe.com/google-pay](https://docs.stripe.com/google-pay?platform=web)): "Las cuentas de Stripe de todo el mundo, excepto de la India, pueden aceptar pagos de Google Pay en moneda local". Requiere HTTPS, registrar cada dominio (incluido `www`) en *Payment method domains* y el encabezado `Permissions-Policy: payment=(self "https://js.stripe.com")`.

## Decisión

- **Ruta B.** Google Pay con Stripe (Express Checkout Element, PaymentIntent creado en el backend con el total recalculado). El botón solo aparece si el navegador y el dispositivo lo soportan.
- **PayPal** con Orders v2 y los botones del JS SDK, como dice la sección 3 del plan.
- Ambos proveedores pasan por el mismo caso de uso del backend: recalcular el total desde la base de datos, apartar stock, confirmar el pago del lado del servidor (captura de PayPal o webhook `payment_intent.succeeded` de Stripe) y marcar la orden como pagada de forma idempotente.
- Stripe también deja pagar con tarjeta directa; se habilita en el mismo componente.

## Riesgo abierto: productos con CBD

- Stripe ([lista de negocios restringidos](https://stripe.com/legal/restricted-businesses)) prohíbe el CBD con THC por encima del límite local y pone el CBD con THC insignificante en **sectores regulados, con revisión adicional antes de aprobar la cuenta**.
- PayPal restringe el CBD en su política de uso aceptable; la versión de México no se pudo leer en línea (respuesta 403) y hay que confirmarla con PayPal.
- Seis productos llevan CBD (2 extractos, 4 Aromazen) y otros dos lo mencionan (ungüento y lubricante).

**Mitigación en el código:** cada producto tiene el campo `venta_en_linea`. Si algún proveedor no aprueba el CBD, esos productos se muestran con "Pedir por WhatsApp" en lugar de "Agregar", sin tocar el resto de la tienda.

**Lo que necesita André:** al abrir PayPal Business y Stripe, declarar que se venden productos con CBD y pedir confirmación por escrito de que se aceptan.

## Consecuencias

- Dos cuentas (PayPal Business y Stripe) y dos webhooks.
- Una sola tabla de pagos con columna `proveedor` para conciliar.
