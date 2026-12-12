/** PayPal Orders v2 (REST). Todos los logs llevan [PayPal]. El secreto nunca sale del servidor. */
import { PagoRechazado } from '../comercio/errores'
import type { PasarelaPayPal } from '../comercio/puertos'
import type { EventoPago, ResultadoCaptura, TipoEvento } from '../comercio/tipos'

const TIPOS: Record<string, TipoEvento> = {
  'PAYMENT.CAPTURE.COMPLETED': 'pago_completado',
  'PAYMENT.CAPTURE.DENIED': 'pago_fallido',
  'PAYMENT.CAPTURE.DECLINED': 'pago_fallido',
  'PAYMENT.CAPTURE.REFUNDED': 'pago_reembolsado',
  'PAYMENT.CAPTURE.REVERSED': 'pago_reembolsado',
}

export const aCentavos = (v: string) => {
  const [e, d = ''] = v.split('.')
  return Number(e) * 100 + Number((d + '00').slice(0, 2))
}
export const aTexto = (c: number) => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`

export class PayPalREST implements PasarelaPayPal {
  private token: string | null = null
  private vence = 0

  constructor(
    private base: string,
    private clientId: string,
    private secreto: string,
    private webhookId: string,
    private http: typeof fetch = fetch,
  ) {}

  private async tokenAcceso(): Promise<string> {
    if (this.token && Date.now() < this.vence - 60_000) return this.token
    const r = await this.http(`${this.base}/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.secreto}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials',
    })
    if (!r.ok) {
      console.error(`[PayPal] No se obtuvo token: ${r.status}`)
      throw new PagoRechazado('PayPal no está disponible')
    }
    const d = (await r.json()) as { access_token: string; expires_in: number }
    this.token = d.access_token
    this.vence = Date.now() + d.expires_in * 1000
    return this.token
  }

  private async enc(extra: Record<string, string> = {}) {
    return { Authorization: `Bearer ${await this.tokenAcceso()}`, 'Content-Type': 'application/json', ...extra }
  }

  async crearOrden(folio: string, monto: number, moneda: string): Promise<string> {
    const r = await this.http(`${this.base}/v2/checkout/orders`, {
      method: 'POST',
      headers: await this.enc({ 'PayPal-Request-Id': `crear-${folio}-${monto}-${Date.now()}` }),
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{ reference_id: folio, custom_id: folio, description: `Pedido ${folio} Sumar Herbal`, amount: { currency_code: moneda, value: aTexto(monto) } }],
        payment_source: { paypal: { experience_context: { brand_name: 'Sumar Herbal', locale: 'es-MX', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' } } },
      }),
    })
    if (!r.ok) {
      console.error(`[PayPal] Error al crear orden de ${folio}: ${r.status} ${(await r.text()).slice(0, 300)}`)
      throw new PagoRechazado('No se pudo iniciar el pago con PayPal')
    }
    const { id } = (await r.json()) as { id: string }
    console.info(`[PayPal] Orden creada ${id} para ${folio} por ${aTexto(monto)} ${moneda}`)
    return id
  }

  private resultado(d: any): ResultadoCaptura {
    const cap = d?.purchase_units?.[0]?.payments?.captures?.[0]
    if (!cap) return { completada: false, montoCentavos: 0, moneda: '', capturaId: null, estadoProveedor: d?.status ?? 'SIN_CAPTURA' }
    return {
      completada: d.status === 'COMPLETED' && cap.status === 'COMPLETED',
      montoCentavos: aCentavos(cap.amount.value),
      moneda: cap.amount.currency_code,
      capturaId: cap.id ?? null,
      estadoProveedor: cap.status ?? '',
    }
  }

  async capturar(id: string): Promise<ResultadoCaptura> {
    let r = await this.http(`${this.base}/v2/checkout/orders/${encodeURIComponent(id)}/capture`, {
      method: 'POST',
      headers: await this.enc({ 'PayPal-Request-Id': `capturar-${id}`, Prefer: 'return=representation' }),
    })
    if (r.status === 422) {
      const texto = await r.text()
      if (texto.includes('ORDER_ALREADY_CAPTURED')) {
        console.info(`[PayPal] ${id} ya estaba capturada; se consulta su estado`)
        r = await this.http(`${this.base}/v2/checkout/orders/${encodeURIComponent(id)}`, { headers: await this.enc() })
      } else {
        console.error(`[PayPal] Error al capturar ${id}: 422 ${texto.slice(0, 300)}`)
        return { completada: false, montoCentavos: 0, moneda: '', capturaId: null, estadoProveedor: 'HTTP 422' }
      }
    }
    if (!r.ok) {
      console.error(`[PayPal] Error al capturar ${id}: ${r.status}`)
      return { completada: false, montoCentavos: 0, moneda: '', capturaId: null, estadoProveedor: `HTTP ${r.status}` }
    }
    const res = this.resultado(await r.json())
    console.info(`[PayPal] Captura ${id}: ${res.estadoProveedor} ${aTexto(res.montoCentavos)} ${res.moneda}`)
    return res
  }

  async leerWebhook(encabezados: Record<string, string>, cuerpo: string): Promise<EventoPago | null> {
    if (!this.webhookId) {
      console.error('[PayPal] Webhook recibido sin PAYPAL_WEBHOOK_ID configurado')
      return null
    }
    const e = Object.fromEntries(Object.entries(encabezados).map(([k, v]) => [k.toLowerCase(), v]))
    const evento = JSON.parse(cuerpo)
    const r = await this.http(`${this.base}/v1/notifications/verify-webhook-signature`, {
      method: 'POST',
      headers: await this.enc(),
      body: JSON.stringify({
        auth_algo: e['paypal-auth-algo'], cert_url: e['paypal-cert-url'], transmission_id: e['paypal-transmission-id'],
        transmission_sig: e['paypal-transmission-sig'], transmission_time: e['paypal-transmission-time'],
        webhook_id: this.webhookId, webhook_event: evento,
      }),
    })
    if (!r.ok || ((await r.json()) as { verification_status?: string }).verification_status !== 'SUCCESS') {
      console.warn(`[PayPal] Firma de webhook no válida (${r.status})`)
      return null
    }
    const tipo = TIPOS[evento.event_type]
    if (!tipo) {
      console.info(`[PayPal] Webhook ${evento.event_type} ignorado`)
      return null
    }
    const recurso = evento.resource ?? {}
    const ordenId = recurso.supplementary_data?.related_ids?.order_id ?? null
    console.info(`[PayPal] Webhook ${evento.event_type} de la orden ${ordenId}`)
    return {
      eventoId: evento.id,
      tipo,
      referencia: ordenId,
      montoCentavos: tipo === 'pago_completado' && recurso.amount?.value ? aCentavos(recurso.amount.value) : null,
      moneda: recurso.amount?.currency_code ?? null,
      capturaId: recurso.id ?? null,
    }
  }
}

/** Solo desarrollo y pruebas de recorrido (PAGOS_SIMULADOS=1). Prohibido en producción. */
export class PayPalSimulado implements PasarelaPayPal {
  private ordenes = new Map<string, number>()
  async crearOrden(folio: string, monto: number): Promise<string> {
    const id = `SIM-${crypto.randomUUID().slice(0, 12).toUpperCase()}`
    this.ordenes.set(id, monto)
    console.info(`[PayPal] (simulado) Orden ${id} para ${folio} por ${aTexto(monto)} MXN`)
    return id
  }
  async capturar(id: string): Promise<ResultadoCaptura> {
    const monto = this.ordenes.get(id)
    if (monto == null) return { completada: false, montoCentavos: 0, moneda: 'MXN', capturaId: null, estadoProveedor: 'NO_EXISTE' }
    console.info(`[PayPal] (simulado) Captura ${id} por ${aTexto(monto)} MXN`)
    return { completada: true, montoCentavos: monto, moneda: 'MXN', capturaId: `CAP-${id}`, estadoProveedor: 'COMPLETED' }
  }
  async leerWebhook(): Promise<EventoPago | null> {
    return null
  }
}
