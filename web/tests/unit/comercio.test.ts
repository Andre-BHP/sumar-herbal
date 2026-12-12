/** Casos de prueba de S1 (legado/backend/tests) portados al núcleo en TypeScript. */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  capturarPayPal,
  cotizarCarrito,
  crearPedido,
  pagarConPayPal,
  pagarConStripe,
  procesarEvento,
  rastrear,
  type Servicios,
} from '@/comercio/casos'
import { AlmacenMemoria } from '@/comercio/memoria'
import { devuelveExistencias, marcarEnviada, nuevoFolio, siguientes, validarCambioManual, validarTransicion } from '@/comercio/reglas'
import type { Notificador, PasarelaPayPal, PasarelaStripe } from '@/comercio/puertos'
import type { EventoPago, Orden, ResultadoCaptura } from '@/comercio/tipos'

class Reloj {
  t = new Date('2026-11-17T12:00:00Z')
  ahora() {
    return new Date(this.t)
  }
  avanzar(min: number) {
    this.t = new Date(this.t.getTime() + min * 60_000)
  }
}

class PayPalFalso implements PasarelaPayPal {
  ordenes = new Map<string, number>()
  capturas = 0
  montoForzado: number | null = null
  rechazar = false
  async crearOrden(_f: string, monto: number) {
    const id = `PAYPAL-${this.ordenes.size + 1}`
    this.ordenes.set(id, monto)
    return id
  }
  async capturar(id: string): Promise<ResultadoCaptura> {
    this.capturas++
    if (this.rechazar) return { completada: false, montoCentavos: 0, moneda: 'MXN', capturaId: null, estadoProveedor: 'DECLINED' }
    return { completada: true, montoCentavos: this.montoForzado ?? this.ordenes.get(id)!, moneda: 'MXN', capturaId: `CAP-${id}`, estadoProveedor: 'COMPLETED' }
  }
  async leerWebhook() {
    return null
  }
}

class StripeFalso implements PasarelaStripe {
  intentos = new Map<string, number>()
  async crearIntento(_f: string, monto: number) {
    const id = `pi_${this.intentos.size + 1}`
    this.intentos.set(id, monto)
    return { id, clientSecret: `${id}_secret` }
  }
  async leerWebhook() {
    return null
  }
}

class Correo implements Notificador {
  enviados: string[] = []
  async pagoConfirmado(o: Orden) {
    this.enviados.push(`Recibimos tu pedido ${o.folio}`)
  }
  async estadoCambiado(o: Orden) {
    this.enviados.push(`Pedido ${o.folio}: ${o.estado}`)
  }
  async avisoTienda(asunto: string) {
    this.enviados.push(`[Tienda] ${asunto}`)
  }
}

const silencio = { info() {}, warn() {}, error() {} }
const CLIENTE = { nombre: 'Ana Pérez', email: 'Ana@Ejemplo.mx', telefono: '3312345678' }
const ENVIO = { calle: 'Av. Patria 100', colonia: 'Centro', ciudad: 'Zapopan', estado: 'Jalisco', cp: '45100' }

let almacen: AlmacenMemoria
let reloj: Reloj
let paypal: PayPalFalso
let stripe: StripeFalso
let correo: Correo
let s: Servicios

beforeEach(() => {
  almacen = new AlmacenMemoria(
    [
      { id: 1, nombre: 'Microdosis Relax', precioCentavos: 20000, stock: 5, ventaEnLinea: true, activo: true },
      { id: 2, nombre: 'Aromazen Lavanda & CBD', precioCentavos: 18000, stock: 3, ventaEnLinea: true, activo: true },
      { id: 3, nombre: 'Cannabidiol 100mg', precioCentavos: 45000, stock: 4, ventaEnLinea: false, activo: true },
    ],
    { costoCentavos: 12000, gratisDesdeCentavos: 100000 },
  )
  reloj = new Reloj()
  paypal = new PayPalFalso()
  stripe = new StripeFalso()
  correo = new Correo()
  s = { almacen, notificador: correo, reloj, log: silencio }
})

const pedido = (lineas: { productoId: number; cantidad: number }[]) => crearPedido(almacen, reloj, { lineas, cliente: CLIENTE, envio: ENVIO })

describe('checkout', () => {
  it('cotiza con precios de la base e ignora los del navegador', async () => {
    const c = await cotizarCarrito(almacen, [{ productoId: 1, cantidad: 2, precio: 1 } as never])
    expect(c).toMatchObject({ subtotalCentavos: 40000, envioCentavos: 12000, totalCentavos: 52000 })
  })

  it('envío gratis desde el monto configurado', async () => {
    const c = await cotizarCarrito(almacen, [{ productoId: 1, cantidad: 5 }])
    expect(c.envioCentavos).toBe(0)
  })

  it('agrupa líneas repetidas', async () => {
    const c = await cotizarCarrito(almacen, [{ productoId: 2, cantidad: 1 }, { productoId: 2, cantidad: 1 }])
    expect(c.lineas[0].cantidad).toBe(2)
  })

  it('no vende en línea lo marcado para WhatsApp', async () => {
    await expect(cotizarCarrito(almacen, [{ productoId: 3, cantidad: 1 }])).rejects.toThrow(/WhatsApp/)
  })

  it('el pedido aparta stock y normaliza el correo', async () => {
    const o = await pedido([{ productoId: 1, cantidad: 2 }])
    expect(o.folio).toMatch(/^SH-[A-Z2-9]{10}$/)
    expect(o.estado).toBe('pendiente')
    expect(o.totalCentavos).toBe(52000)
    expect(o.cliente.email).toBe('ana@ejemplo.mx')
    expect(almacen.stock(1)).toBe(3)
  })

  it('stock insuficiente no aparta nada', async () => {
    await expect(pedido([{ productoId: 2, cantidad: 4 }])).rejects.toMatchObject({ codigo: 409 })
    expect(almacen.stock(2)).toBe(3)
  })

  it('el apartado vencido devuelve el stock', async () => {
    await pedido([{ productoId: 2, cantidad: 3 }])
    await expect(pedido([{ productoId: 2, cantidad: 1 }])).rejects.toMatchObject({ codigo: 409 })
    reloj.avanzar(16)
    await pedido([{ productoId: 2, cantidad: 1 }])
    expect(almacen.stock(2)).toBe(2)
  })

  it('valida datos del cliente', async () => {
    await expect(crearPedido(almacen, reloj, { lineas: [{ productoId: 1, cantidad: 1 }], cliente: { ...CLIENTE, telefono: '1' }, envio: ENVIO })).rejects.toThrow(/teléfono/)
    await expect(crearPedido(almacen, reloj, { lineas: [{ productoId: 1, cantidad: 1 }], cliente: CLIENTE, envio: { ...ENVIO, cp: 'abc' } })).rejects.toThrow(/postal/)
  })

  it('rastrea solo con folio y correo correctos', async () => {
    const o = await pedido([{ productoId: 1, cantidad: 1 }])
    expect((await rastrear(almacen, o.folio.toLowerCase(), 'ANA@ejemplo.mx')).estado).toBe('pendiente')
    await expect(rastrear(almacen, o.folio, 'otra@ejemplo.mx')).rejects.toMatchObject({ codigo: 404 })
  })
})

describe('PayPal', () => {
  it('crea la orden con el total del servidor', async () => {
    const o = await pedido([{ productoId: 1, cantidad: 2 }])
    const id = await pagarConPayPal(almacen, paypal, reloj, o.folio)
    expect(paypal.ordenes.get(id)).toBe(52000)
  })

  it('captura, marca pagada, avisa y es idempotente', async () => {
    const o = await pedido([{ productoId: 1, cantidad: 1 }])
    const id = await pagarConPayPal(almacen, paypal, reloj, o.folio)
    expect(await capturarPayPal(s, paypal, id)).toEqual({ folio: o.folio, estado: 'pagado' })
    expect(await capturarPayPal(s, paypal, id)).toEqual({ folio: o.folio, estado: 'pagado' })
    expect(paypal.capturas).toBe(1)
    expect(correo.enviados.some((a) => a.includes(o.folio))).toBe(true)
  })

  it('monto distinto no marca pagada y avisa a la tienda', async () => {
    const o = await pedido([{ productoId: 1, cantidad: 1 }])
    paypal.montoForzado = 100
    const id = await pagarConPayPal(almacen, paypal, reloj, o.folio)
    await expect(capturarPayPal(s, paypal, id)).rejects.toMatchObject({ codigo: 402 })
    expect((await rastrear(almacen, o.folio, 'ana@ejemplo.mx')).estado).toBe('pendiente')
    expect(correo.enviados).toContain('[Tienda] Pago con monto distinto')
  })

  it('pago rechazado', async () => {
    const o = await pedido([{ productoId: 1, cantidad: 1 }])
    paypal.rechazar = true
    const id = await pagarConPayPal(almacen, paypal, reloj, o.folio)
    await expect(capturarPayPal(s, paypal, id)).rejects.toMatchObject({ codigo: 402 })
  })

  it('no cobra un apartado vencido', async () => {
    const o = await pedido([{ productoId: 1, cantidad: 1 }])
    reloj.avanzar(20)
    await expect(pagarConPayPal(almacen, paypal, reloj, o.folio)).rejects.toMatchObject({ codigo: 402 })
  })

  it('webhook de respaldo y evento repetido', async () => {
    const o = await pedido([{ productoId: 1, cantidad: 1 }])
    const id = await pagarConPayPal(almacen, paypal, reloj, o.folio)
    const ev: EventoPago = { eventoId: 'WH-1', tipo: 'pago_completado', referencia: id, montoCentavos: 32000, moneda: 'MXN', capturaId: 'CAP-1' }
    expect(await procesarEvento(s, 'paypal', ev)).toBe('pagada')
    expect(await procesarEvento(s, 'paypal', ev)).toBe('repetido')
  })

  it('reembolso marca reembolsado y devuelve existencias', async () => {
    const o = await pedido([{ productoId: 1, cantidad: 2 }])
    const id = await pagarConPayPal(almacen, paypal, reloj, o.folio)
    await capturarPayPal(s, paypal, id)
    expect(almacen.stock(1)).toBe(3)
    expect(await procesarEvento(s, 'paypal', { eventoId: 'WH-R', tipo: 'pago_reembolsado', referencia: id })).toBe('reembolsado')
    expect(almacen.stock(1)).toBe(5)
    const o2 = await rastrear(almacen, o.folio, 'ana@ejemplo.mx')
    expect(o2.estado).toBe('reembolsado')
    expect(o2.historial.map((h) => h.a)).toEqual(['pendiente', 'pagado', 'reembolsado'])
    expect(correo.enviados).toContain(`Pedido ${o.folio}: reembolsado`)
  })
})

describe('Stripe', () => {
  it('intento con el total del servidor y webhook', async () => {
    const o = await pedido([{ productoId: 2, cantidad: 1 }])
    expect(await pagarConStripe(almacen, stripe, reloj, o.folio)).toBe('pi_1_secret')
    expect(stripe.intentos.get('pi_1')).toBe(30000)
    expect(await procesarEvento(s, 'stripe', { eventoId: 'evt_1', tipo: 'pago_completado', referencia: 'pi_1', montoCentavos: 30000, moneda: 'mxn' })).toBe('pagada')
  })

  it('pago tardío reactiva si todavía hay stock', async () => {
    const o = await pedido([{ productoId: 2, cantidad: 1 }])
    await pagarConStripe(almacen, stripe, reloj, o.folio)
    reloj.avanzar(20)
    await pedido([{ productoId: 1, cantidad: 1 }])
    expect(almacen.stock(2)).toBe(3)
    expect(await procesarEvento(s, 'stripe', { eventoId: 'evt_2', tipo: 'pago_completado', referencia: 'pi_1', montoCentavos: 30000, moneda: 'mxn' })).toBe('pagada')
    expect(almacen.stock(2)).toBe(2)
  })

  it('pago tardío sin stock avisa para reembolsar', async () => {
    const o = await pedido([{ productoId: 2, cantidad: 3 }])
    await pagarConStripe(almacen, stripe, reloj, o.folio)
    reloj.avanzar(20)
    await pedido([{ productoId: 2, cantidad: 3 }])
    expect(await procesarEvento(s, 'stripe', { eventoId: 'evt_3', tipo: 'pago_completado', referencia: 'pi_1', montoCentavos: 66000, moneda: 'mxn' })).toBe('sin_stock')
    expect(correo.enviados).toContain('[Tienda] Pago sin existencias')
    expect(almacen.stock(2)).toBe(0)
  })
})

describe('reglas', () => {
  it('transiciones de estado', () => {
    expect(() => validarTransicion('pendiente', 'enviado')).toThrow()
    expect(() => validarTransicion('enviado', 'pagado')).toThrow()
    expect(() => validarTransicion('pagado', 'cancelado')).toThrow()
    expect(() => validarTransicion('cancelado', 'pendiente')).toThrow()
    expect(() => validarTransicion('reembolsado', 'enviado')).toThrow()
    expect(() => validarTransicion('pagado', 'preparando')).not.toThrow()
    expect(() => validarTransicion('preparando', 'enviado')).not.toThrow()
    expect(() => validarTransicion('enviado', 'entregado')).not.toThrow()
    expect(() => validarTransicion('entregado', 'reembolsado')).not.toThrow()
  })

  it('enviar exige paquetería y guía, y anota el historial', () => {
    const o = { estado: 'pagado', historial: [] } as unknown as Orden
    expect(() => marcarEnviada(o, '', '123', new Date())).toThrow(/guía/)
    marcarEnviada(o, 'Estafeta', '123', new Date('2026-11-20T10:00:00Z'), 'ventas@sumar')
    expect(o.estado).toBe('enviado')
    expect(o.enviadoEn?.toISOString()).toBe('2026-11-20T10:00:00.000Z')
    expect(o.historial).toEqual([{ de: 'pagado', a: 'enviado', por: 'ventas@sumar', fecha: new Date('2026-11-20T10:00:00Z'), nota: null }])
  })

  it('cambio manual: el pago no se marca a mano y enviado pide guía', () => {
    expect(() => validarCambioManual('pendiente', 'pagado')).toThrow(/PayPal o Stripe/)
    expect(() => validarCambioManual('pagado', 'enviado', 'DHL', '')).toThrow(/guía/)
    expect(() => validarCambioManual('pagado', 'enviado', 'DHL', '99')).not.toThrow()
    expect(() => validarCambioManual('preparando', 'preparando')).not.toThrow()
  })

  it('qué cambios devuelven existencias', () => {
    expect(devuelveExistencias('pendiente', 'cancelado')).toBe(true)
    expect(devuelveExistencias('pagado', 'reembolsado')).toBe(true)
    expect(devuelveExistencias('preparando', 'reembolsado')).toBe(true)
    expect(devuelveExistencias('enviado', 'reembolsado')).toBe(false)
    expect(devuelveExistencias('entregado', 'reembolsado')).toBe(false)
  })

  it('siguientes estados posibles', () => {
    expect(siguientes('pendiente')).toEqual(['pagado', 'cancelado'])
    expect(siguientes('cancelado')).toEqual([])
  })

  it('folios únicos y legibles', () => {
    const folios = new Set(Array.from({ length: 500 }, () => nuevoFolio()))
    expect(folios.size).toBe(500)
  })
})
