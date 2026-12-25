/** Panel nuevo sobre PostgreSQL: dos ventanas a la vez, permisos por rol en la acción misma y búsqueda. */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { capturarPayPal, crearPedido, pagarConPayPal, type Servicios } from '@/comercio/casos'
import { cambiarEstados } from '@/panel/acciones'
import { datosHoy, detallePedido, paginaPedidos, porAtender } from '@/panel/datos'
import type { Personal } from '@/servicios/personal'
import { AlmacenPayload } from '@/servicios/almacen-payload'
import { notificador } from '@/servicios/notificador'
import { PayPalSimulado } from '@/servicios/paypal'

// La acción toma los encabezados de la petición de Next; aquí no hay petición.
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))

let payload: Payload
let s: Servicios
let prod: number
const gente: Record<string, any> = {}
const paypal = new PayPalSimulado()
const quien = (rol: string) => ({ payload, user: { ...gente[rol], collection: 'usuarios' } }) as unknown as Personal
const nuevo = async (nombre = 'Lucía Peña', cantidad = 2) => {
  const o = await crearPedido(s.almacen, s.reloj, {
    lineas: [{ productoId: prod, cantidad }],
    cliente: { nombre, email: 'lucia@ejemplo.mx', telefono: '3398760011' },
    envio: { calle: 'Av. Juárez 50', colonia: 'Centro', ciudad: 'Guadalajara', estado: 'Jalisco', cp: '44100' },
  })
  await capturarPayPal(s, paypal, await pagarConPayPal(s.almacen, paypal, s.reloj, o.folio))
  const { docs } = await payload.find({ collection: 'pedidos', where: { folio: { equals: o.folio } }, depth: 0, overrideAccess: true })
  return docs[0].id as number
}
const estado = async (id: number) => (await payload.findByID({ collection: 'pedidos', id, depth: 0, overrideAccess: true })).estado
const quedan = async () => (await payload.findByID({ collection: 'productos', id: prod, depth: 0, overrideAccess: true })).stock

beforeAll(async () => {
  payload = await getPayload({ config })
  s = { almacen: new AlmacenPayload(payload), notificador: notificador(), reloj: { ahora: () => new Date() }, log: { info() {}, warn() {}, error() {} } }
  prod = (await payload.create({ collection: 'productos', data: { nombre: 'Tintura de Toronjil', linea: 'Tinturas', precio: 180, stock: 60, stockMinimo: 3 }, overrideAccess: true })).id
  for (const rol of ['admin', 'ventas', 'almacen'])
    gente[rol] = await payload.create({ collection: 'usuarios', data: { nombre: `Nueva ${rol}`, email: `${rol}@nuevo.mx`, password: 'segura-12345', rol } as never, overrideAccess: true })
})

// Las demás pruebas cuentan pedidos: aquí no se deja ninguno.
afterAll(async () => {
  await payload.delete({ collection: 'pedidos', where: { 'cliente.email': { equals: 'lucia@ejemplo.mx' } }, overrideAccess: true })
  await payload.delete({ collection: 'productos', id: prod, overrideAccess: true }).catch(() => {})
})

describe('cambiar pedidos', () => {
  it('dos ventanas a la vez: una lo mueve y la otra se entera, sin repetir el cambio', async () => {
    const id = await nuevo()
    const [a, b] = await Promise.all([cambiarEstados(quien('admin'), [{ id, de: 'pagado' }], 'preparando'), cambiarEstados(quien('almacen'), [{ id, de: 'pagado' }], 'preparando')])
    expect(a.hechos.length + b.hechos.length).toBe(1)
    expect(a.movidos.length + b.movidos.length).toBe(1)
    const p = await payload.findByID({ collection: 'pedidos', id, depth: 0, overrideAccess: true })
    expect(p.historial!.filter((h) => h.a === 'preparando')).toHaveLength(1)
  })

  it('preparar, enviar y entregar; enviado pide paquetería y guía', async () => {
    const id = await nuevo()
    await cambiarEstados(quien('almacen'), [{ id, de: 'pagado' }], 'preparando')
    await expect(cambiarEstados(quien('almacen'), [{ id, de: 'preparando' }], 'enviado')).rejects.toThrow()
    expect(await estado(id)).toBe('preparando')
    await cambiarEstados(quien('almacen'), [{ id, de: 'preparando' }], 'enviado', { paqueteria: 'DHL', guia: 'G-1' })
    await cambiarEstados(quien('almacen'), [{ id, de: 'enviado' }], 'entregado')
    const d = await detallePedido(payload, id, { pago: true })
    expect(d).toMatchObject({ estado: 'entregado', paqueteria: 'DHL', guia: 'G-1', piezas: 2 })
    expect(d!.historial.map((h) => h.a)).toEqual(['pendiente', 'pagado', 'preparando', 'enviado', 'entregado'])
    expect(d!.pago).toBeTruthy()
    expect((await detallePedido(payload, id, { pago: false }))!.pago).toBeFalsy()
  })

  it('almacén no reembolsa ni llamando a la acción; administración sí y las piezas vuelven una vez', async () => {
    const id = await nuevo()
    const antes = await quedan()
    await expect(cambiarEstados(quien('almacen'), [{ id, de: 'pagado' }], 'reembolsado')).rejects.toThrow()
    expect(await estado(id)).toBe('pagado')
    const [a, b] = await Promise.all([1, 2].map(() => cambiarEstados(quien('admin'), [{ id, de: 'pagado' }], 'reembolsado')))
    expect(a.hechos.length + b.hechos.length).toBe(1)
    expect(await quedan()).toBe(antes! + 2)
  })
})

describe('leer', () => {
  it('busca por folio, nombre sin acentos y teléfono; nada raro con comodines', async () => {
    const id = await nuevo('Ramón Ñúñez')
    const folio = (await detallePedido(payload, id, { pago: false }))!.folio
    const busca = async (q: string) => (await paginaPedidos(payload, { vista: 'todos', q })).filas.map((f) => f.id)
    expect(await busca(folio.toLowerCase())).toEqual([id])
    expect(await busca('ramon nunez')).toContain(id)
    expect((await busca('33 9876 0011')).length).toBeGreaterThan(1)
    expect(await busca("%'; DROP TABLE pedidos; --")).toEqual([])
    expect(await busca('%')).toEqual([])
  })

  it('las cuentas de Hoy, de la navegación y de las vistas coinciden', async () => {
    const [h, n, p] = await Promise.all([datosHoy(payload, { ahora: new Date(), movimientos: false }), porAtender(payload), paginaPedidos(payload, { vista: 'preparar' })])
    expect(h.porPreparar.total + h.porEnviar.total).toBe(n)
    expect(p.cuentas.preparar).toBe(h.porPreparar.total)
    expect(p.cuentas.enviar).toBe(h.porEnviar.total)
    expect(h.dias).toHaveLength(91)
    expect(h.movimientos).toBeNull()
  })
})
