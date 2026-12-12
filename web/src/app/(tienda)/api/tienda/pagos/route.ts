import { config } from '@/servicios/config'

/** Solo identificadores públicos; los secretos nunca salen del servidor. */
export function GET() {
  const c = config()
  return Response.json({
    paypalClientId: c.pagosSimulados ? 'simulado' : c.paypalClientId || null,
    stripeLlavePublicable: c.stripePublicable || null,
    moneda: 'MXN',
  })
}
