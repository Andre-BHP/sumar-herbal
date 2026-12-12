/** Configuración de servidor. Los secretos vienen de .env o del panel de Railway. */
export function config() {
  const e = process.env
  const c = {
    produccion: e.APP_ENTORNO === 'produccion',
    urlSitio: e.NEXT_PUBLIC_URL_SITIO ?? 'http://localhost:3000',
    minutosApartado: Number(e.MINUTOS_APARTADO ?? 15),
    pagosSimulados: e.PAGOS_SIMULADOS === '1',
    paypalModo: e.PAYPAL_MODO === 'live' ? 'live' : 'sandbox',
    paypalClientId: e.PAYPAL_CLIENT_ID ?? '',
    paypalSecreto: e.PAYPAL_SECRET ?? '',
    paypalWebhookId: e.PAYPAL_WEBHOOK_ID ?? '',
    stripePublicable: e.NEXT_PUBLIC_STRIPE_LLAVE_PUBLICABLE ?? '',
    stripeSecreta: e.STRIPE_LLAVE_SECRETA ?? '',
    stripeWebhookSecret: e.STRIPE_WEBHOOK_SECRET ?? '',
    stripeOxxo: e.STRIPE_OXXO === '1',
    resendLlave: e.RESEND_API_KEY ?? '',
    correoRemitente: e.CORREO_REMITENTE ?? 'Sumar Herbal <pedidos@example.com>',
    correoTienda: e.CORREO_TIENDA ?? '',
  }
  if (c.produccion && c.pagosSimulados) throw new Error('PAGOS_SIMULADOS no se permite en producción')
  return c
}

export const paypalBase = (modo: string) => (modo === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com')
