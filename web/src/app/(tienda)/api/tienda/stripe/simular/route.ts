import { pagarConStripe, procesarEvento } from '@/comercio/casos'
import { config } from '@/servicios/config'
import { contenedor } from '@/servicios/contenedor'
import { esquemaFolio, manejar } from '@/servicios/http'
import { limite } from '@/servicios/limite'
import { StripeSimulado } from '@/servicios/stripe'

/**
 * Solo con PAGOS_SIMULADOS=1 (prohibido en producción): crea el intento y procesa el mismo evento
 * payment_intent.succeeded que mandaría Stripe, por el mismo camino del webhook real.
 */
export const POST = (req: Request) =>
  manejar(async () => {
    if (!config().pagosSimulados) return Response.json({ detail: 'No disponible' }, { status: 404 })
    limite(req, 'pago')
    const { folio } = esquemaFolio.parse(await req.json())
    const c = await contenedor()
    const secreto = await pagarConStripe(c.almacen, c.stripe, c.reloj, folio)
    const id = secreto.replace(/_secret_simulado$/, '')
    const monto = (c.stripe as StripeSimulado).intentos.get(id) ?? null
    const resultado = await procesarEvento(c, 'stripe', { eventoId: `evt_sim_${id}`, tipo: 'pago_completado', referencia: id, montoCentavos: monto, moneda: 'mxn', capturaId: `ch_sim_${id}` })
    return { resultado }
  })
