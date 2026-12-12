/** Integración: núcleo de comercio sobre Payload y PostgreSQL real (SQL atómico, transacciones y hooks del panel). */
import { beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { capturarPayPal, crearPedido, pagarConPayPal, procesarEvento, type Servicios } from '@/comercio/casos'
import { AlmacenPayload } from '@/servicios/almacen-payload'
import { PayPalSimulado } from '@/servicios/paypal'
import { notificador } from '@/servicios/notificador'

let payload: Payload
let s: Servicios
let p1: number
let p2: number
const paypal = new PayPalSimulado()
const CLIENTE = { nombre: 'Ana Pérez', email: 'ana@ejemplo.mx', telefono: '3312345678' }
const ENVIO = { calle: 'Av. Patria 100', colonia: 'Centro', ciudad: 'Zapopan', estado: 'Jalisco', cp: '45100' }
const stock = async (id: number) => (await payload.findByID({ collection: 'productos', id, overrideAccess: true })).stock
const pedido = (productoId: number, cantidad: number) => crearPedido(s.almacen, s.reloj, { lineas: [{ productoId, cantidad }], cliente: CLIENTE, envio: ENVIO })

beforeAll(async () => {
  payload = await getPayload({ config })
  s = { almacen: new AlmacenPayload(payload), notificador: notificador(), reloj: { ahora: () => new Date() }, log: { info() {}, warn() {}, error() {} } }
  await payload.updateGlobal({ slug: 'envio', data: { costo: 120, gratisDesde: 1000, zonas: [] } })
  p1 = (await payload.create({ collection: 'productos', data: { nombre: 'Microdosis Relax', linea: 'Microdosis', precio: 200, stock: 20 }, overrideAccess: true })).id
  p2 = (await payload.create({ collection: 'productos', data: { nombre: 'Aromazen Lavanda', linea: 'Aromaterapia', precio: 180, stock: 3 }, overrideAccess: true })).id
})

describe('PostgreSQL', () => {
  it('aparta stock y calcula el total desde la base', async () => {
    const o = await pedido(p1, 2)
    expect(o.totalCentavos).toBe(52000)
    expect(await stock(p1)).toBe(18)
  })

  it('pedidos simultáneos no venden de más', async () => {
    const r = await Promise.allSettled([pedido(p2, 2), pedido(p2, 2), pedido(p2, 2)])
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1)
    expect(await stock(p2)).toBe(1)
  })

  it('captura idempotente y monto verificado', async () => {
    const o = await pedido(p1, 1)
    const id = await pagarConPayPal(s.almacen, paypal, s.reloj, o.folio)
    expect(await capturarPayPal(s, paypal, id)).toEqual({ folio: o.folio, estado: 'pagado' })
    expect(await capturarPayPal(s, paypal, id)).toEqual({ folio: o.folio, estado: 'pagado' })
    const pagos = await payload.find({ collection: 'pagos', where: { referencia: { equals: id } }, overrideAccess: true })
    expect(pagos.docs[0].estado).toBe('capturado')
  })

  it('webhook repetido no cambia nada', async () => {
    const o = await pedido(p1, 1)
    const id = await pagarConPayPal(s.almacen, paypal, s.reloj, o.folio)
    const ev = { eventoId: `WH-${o.folio}`, tipo: 'pago_completado' as const, referencia: id, montoCentavos: o.totalCentavos, moneda: 'MXN' }
    expect(await procesarEvento(s, 'paypal', ev)).toBe('pagada')
    expect(await procesarEvento(s, 'paypal', ev)).toBe('repetido')
  })
})

describe('panel de Payload', () => {
  it('no deja marcar pagado a mano, exige guía para enviar y avisa al cliente', async () => {
    const o = await pedido(p1, 1)
    const admin = { rol: 'admin', id: 1, collection: 'usuarios' } as never
    await expect(payload.update({ collection: 'pedidos', id: o.id, data: { estado: 'pagado' }, user: admin, overrideAccess: false })).rejects.toThrow(/PayPal o Stripe/)
    const id = await pagarConPayPal(s.almacen, paypal, s.reloj, o.folio)
    await capturarPayPal(s, paypal, id)
    await expect(payload.update({ collection: 'pedidos', id: o.id, data: { estado: 'enviado' }, user: admin, overrideAccess: false })).rejects.toThrow(/guía/)
    const enviado = await payload.update({ collection: 'pedidos', id: o.id, data: { estado: 'enviado', paqueteria: 'Estafeta', guia: '123' }, user: admin, overrideAccess: false })
    expect(enviado.enviadoEn).toBeTruthy()
    expect(notificador().enviados.some((e) => e.asunto.includes('va en camino'))).toBe(true)
  })

  it('cancelar desde el panel devuelve el stock una sola vez', async () => {
    const antes = await stock(p1)
    const o = await pedido(p1, 1)
    expect(await stock(p1)).toBe(antes - 1)
    const admin = { rol: 'admin', id: 1, collection: 'usuarios' } as never
    await payload.update({ collection: 'pedidos', id: o.id, data: { estado: 'cancelado' }, user: admin, overrideAccess: false })
    expect(await stock(p1)).toBe(antes)
    await expect(payload.update({ collection: 'pedidos', id: o.id, data: { estado: 'pendiente' }, user: admin, overrideAccess: false })).rejects.toThrow()
    expect(await stock(p1)).toBe(antes)
  })

  it('el público no ve pedidos ni pagos y no puede darse rol de admin', async () => {
    await expect(payload.find({ collection: 'pedidos', overrideAccess: false })).rejects.toThrow()
    const u = await payload.create({ collection: 'usuarios', data: { nombre: 'X', email: 'x@ejemplo.mx', password: 'segura-12345', rol: 'admin' }, overrideAccess: false })
    expect(u.rol).toBe('cliente')
  })
})
