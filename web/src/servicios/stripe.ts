/** Stripe: PaymentIntent para el Express Checkout Element (Google Pay, Apple Pay, tarjeta y OXXO). Logs con [Stripe]. */
import Stripe from 'stripe'
import { PagoRechazado } from '../comercio/errores'
import type { PasarelaStripe } from '../comercio/puertos'
import type { EventoPago } from '../comercio/tipos'

export class StripePasarela implements PasarelaStripe {
  private cliente: Stripe | null

  constructor(llaveSecreta: string, private webhookSecret: string, private conOxxo: boolean) {
    this.cliente = llaveSecreta ? new Stripe(llaveSecreta) : null
  }

  async crearIntento(folio: string, monto: number, moneda: string, email: string) {
    if (!this.cliente) throw new PagoRechazado('Google Pay no está configurado')
    try {
      const pi = await this.cliente.paymentIntents.create(
        {
          amount: monto,
          currency: moneda.toLowerCase(),
          automatic_payment_methods: { enabled: true },
          metadata: { folio },
          receipt_email: email,
          description: `Pedido ${folio} Sumar Herbal`,
          ...(this.conOxxo ? { payment_method_options: { oxxo: { expires_after_days: 2 } } } : {}),
        },
        { idempotencyKey: `intento-${folio}-${monto}` },
      )
      console.info(`[Stripe] Intento ${pi.id} para ${folio} por ${monto} centavos`)
      return { id: pi.id, clientSecret: pi.client_secret! }
    } catch (e) {
      console.error(`[Stripe] Error al crear intento de ${folio}: ${(e as Error).message}`)
      throw new PagoRechazado('No se pudo iniciar el pago')
    }
  }

  async leerWebhook(cuerpo: string, firma: string): Promise<EventoPago | null> {
    let ev: Stripe.Event
    try {
      ev = Stripe.webhooks.constructEvent(cuerpo, firma, this.webhookSecret)
    } catch {
      console.warn('[Stripe] Firma de webhook no válida')
      return null
    }
    const o = ev.data.object as any
    switch (ev.type) {
      case 'payment_intent.succeeded':
        return { eventoId: ev.id, tipo: 'pago_completado', referencia: o.id, montoCentavos: o.amount_received, moneda: o.currency, capturaId: o.latest_charge ?? null }
      case 'payment_intent.payment_failed':
        return { eventoId: ev.id, tipo: 'pago_fallido', referencia: o.id }
      case 'charge.refunded':
        return o.refunded ? { eventoId: ev.id, tipo: 'pago_reembolsado', referencia: o.payment_intent } : null
      default:
        console.info(`[Stripe] Webhook ${ev.type} ignorado`)
        return null
    }
  }
}

/** Solo desarrollo (PAGOS_SIMULADOS=1): imita el intento y el webhook de Stripe sin llaves. */
export class StripeSimulado implements PasarelaStripe {
  readonly intentos = new Map<string, number>()
  async crearIntento(folio: string, monto: number) {
    const id = `pi_sim_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`
    this.intentos.set(id, monto)
    console.info(`[Stripe] (simulado) Intento ${id} para ${folio} por ${monto} centavos`)
    return { id, clientSecret: `${id}_secret_simulado` }
  }
  async leerWebhook(): Promise<EventoPago | null> {
    return null
  }
}
