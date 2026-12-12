/** Arma los servicios concretos. Se crea una vez por proceso. */
import config_ from '@payload-config'
import { getPayload } from 'payload'
import type { Servicios } from '../comercio/casos'
import type { PasarelaPayPal, PasarelaStripe } from '../comercio/puertos'
import { AlmacenPayload } from './almacen-payload'
import { config, paypalBase } from './config'
import { notificador } from './notificador'
import { PayPalREST, PayPalSimulado } from './paypal'
import { StripePasarela, StripeSimulado } from './stripe'

export interface Contenedor extends Servicios {
  paypal: PasarelaPayPal
  stripe: PasarelaStripe
}

let unico: Promise<Contenedor> | null = null

export function contenedor(): Promise<Contenedor> {
  if (!unico) {
    unico = (async () => {
      const c = config()
      const payload = await getPayload({ config: config_ })
      return {
        almacen: new AlmacenPayload(payload),
        notificador: notificador(),
        reloj: { ahora: () => new Date() },
        log: console,
        paypal: c.pagosSimulados ? new PayPalSimulado() : new PayPalREST(paypalBase(c.paypalModo), c.paypalClientId, c.paypalSecreto, c.paypalWebhookId),
        stripe: c.pagosSimulados ? new StripeSimulado() : new StripePasarela(c.stripeSecreta, c.stripeWebhookSecret, c.stripeOxxo),
      }
    })()
  }
  return unico
}
