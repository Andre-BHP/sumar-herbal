/**
 * Integración del backend nuevo sobre PostgreSQL: cupones con SQL atómico, envío por zona, roles y
 * permisos (des-002: cambiar el id o el rol no da acceso), historial, bitácora, tablero y Excel.
 */
import ExcelJS from 'exceljs'
import { beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { capturarPayPal, cotizarCarrito, crearPedido, pagarConPayPal, procesarEvento, type Servicios } from '@/comercio/casos'
import { AlmacenPayload } from '@/servicios/almacen-payload'
import { PayPalSimulado } from '@/servicios/paypal'
import { notificador } from '@/servicios/notificador'
import { datosTablero } from '@/servicios/tablero'
import { exportar, seguro } from '@/servicios/exportar'

let payload: Payload
let s: Servicios
let prod: number
let otro: number
const paypal = new PayPalSimulado()
const usuarios: Record<string, any> = {}
const CLIENTE = { nombre: 'Rosa Díaz', email: 'rosa@ejemplo.mx', telefono: '3398765432' }
const GDL = { calle: 'Av. Juárez 50', colonia: 'Centro', ciudad: 'Guadalajara', estado: 'Jalisco', cp: '44100' }
const MERIDA = { calle: 'Calle 60 1', colonia: 'Centro', ciudad: 'Mérida', estado: 'Yucatán', cp: '97000' }

const como = (rol: string) => ({ ...usuarios[rol], collection: 'usuarios' }) as never
const pagado = async (productoId: number, cantidad = 1, extra: Record<string, unknown> = {}) => {
  const o = await crearPedido(s.almacen, s.reloj, { lineas: [{ productoId, cantidad }], cliente: CLIENTE, envio: GDL, ...extra })
  await capturarPayPal(s, paypal, await pagarConPayPal(s.almacen, paypal, s.reloj, o.folio))
  return o
}

beforeAll(async () => {
  payload = await getPayload({ config })
  s = { almacen: new AlmacenPayload(payload), notificador: notificador(), reloj: { ahora: () => new Date() }, log: { info() {}, warn() {}, error() {} } }
  await payload.updateGlobal({
    slug: 'envio',
    data: { costo: 150, gratisDesde: null, zonas: [{ nombre: 'Zona metropolitana', estados: ['Jalisco'], costo: 80, gratisDesde: 600 }] },
  })
  prod = (await payload.create({ collection: 'productos', data: { nombre: 'Tintura de Pasiflora', linea: 'Tinturas', precio: 250, stock: 40, stockMinimo: 3 }, overrideAccess: true })).id
  otro = (await payload.create({ collection: 'productos', data: { nombre: 'Jabón de Avena', linea: 'Cuidado personal', precio: 90, stock: 2, stockMinimo: 5 }, overrideAccess: true })).id
  for (const rol of ['admin', 'ventas', 'almacen', 'cliente']) {
    usuarios[rol] = await payload.create({
      collection: 'usuarios',
      data: { nombre: `Persona ${rol}`, email: `${rol}@panel.mx`, password: 'segura-12345', rol } as never,
      overrideAccess: true,
    })
  }
  await payload.create({ collection: 'cupones', data: { codigo: 'una vez', tipo: 'monto', valor: 50, usosMaximos: 1 } as never, overrideAccess: true })
  await payload.create({ collection: 'cupones', data: { codigo: 'VERANO', tipo: 'porcentaje', valor: 10, hasta: '2020-01-01T00:00:00Z' } as never, overrideAccess: true })
})

describe('envío por zona y cupones en PostgreSQL', () => {
  it('Jalisco paga la zona y Yucatán la tarifa general', async () => {
    const l = [{ productoId: prod, cantidad: 1 }]
    expect((await cotizarCarrito(s.almacen, l, { estado: 'Jalisco' })).envioCentavos).toBe(8000)
    expect((await cotizarCarrito(s.almacen, l, { estado: 'Yucatán' })).envioCentavos).toBe(15000)
    expect((await cotizarCarrito(s.almacen, [{ productoId: prod, cantidad: 3 }], { estado: 'Jalisco' })).envioCentavos).toBe(0)
  })

  it('el código se guarda en mayúsculas y un cupón vencido se rechaza', async () => {
    const c = await payload.find({ collection: 'cupones', where: { codigo: { equals: 'UNAVEZ' } }, overrideAccess: true })
    expect(c.totalDocs).toBe(1)
    await expect(cotizarCarrito(s.almacen, [{ productoId: prod, cantidad: 1 }], { cupon: 'verano' })).rejects.toThrow(/venció/)
  })

  it('dos pedidos simultáneos no canjean dos veces un cupón de un solo uso', async () => {
    const r = await Promise.allSettled([
      crearPedido(s.almacen, s.reloj, { lineas: [{ productoId: prod, cantidad: 1 }], cliente: CLIENTE, envio: MERIDA, cupon: 'unavez' }),
      crearPedido(s.almacen, s.reloj, { lineas: [{ productoId: prod, cantidad: 1 }], cliente: { ...CLIENTE, email: 'otra@ejemplo.mx' }, envio: MERIDA, cupon: 'UNAVEZ' }),
    ])
    const ok = r.filter((x) => x.status === 'fulfilled')
    expect(ok).toHaveLength(1)
    const o = (ok[0] as PromiseFulfilledResult<any>).value
    expect(o).toMatchObject({ descuentoCentavos: 5000, envioCentavos: 15000, totalCentavos: 25000 - 5000 + 15000, cuponCodigo: 'UNAVEZ' })
    const c = await payload.find({ collection: 'cupones', where: { codigo: { equals: 'UNAVEZ' } }, overrideAccess: true })
    expect(c.docs[0].usos).toBe(1)
  })

  it('cancelar desde el panel devuelve el uso del cupón', async () => {
    const [cup] = (await payload.find({ collection: 'cupones', where: { codigo: { equals: 'UNAVEZ' } }, overrideAccess: true })).docs
    const ped = await payload.find({ collection: 'pedidos', where: { cuponCodigo: { equals: 'UNAVEZ' } }, overrideAccess: true })
    await payload.update({ collection: 'pedidos', id: ped.docs[0].id, data: { estado: 'cancelado' }, user: como('ventas'), overrideAccess: false })
    expect((await payload.findByID({ collection: 'cupones', id: cup.id, overrideAccess: true })).usos).toBe(0)
  })
})

describe('roles y permisos', () => {
  it('ventas no edita productos; almacén sí', async () => {
    await expect(payload.update({ collection: 'productos', id: prod, data: { precio: 1 }, user: como('ventas'), overrideAccess: false })).rejects.toThrow()
    const r = await payload.update({ collection: 'productos', id: prod, data: { stock: 39 }, user: como('almacen'), overrideAccess: false })
    expect(r.stock).toBe(39)
  })

  it('almacén prepara y envía, pero no cancela ni reembolsa', async () => {
    const o = await pagado(prod)
    await payload.update({ collection: 'pedidos', id: o.id, data: { estado: 'preparando' }, user: como('almacen'), overrideAccess: false })
    await expect(payload.update({ collection: 'pedidos', id: o.id, data: { estado: 'reembolsado' }, user: como('almacen'), overrideAccess: false })).rejects.toThrow(/Almacén/)
    const enviado = await payload.update({ collection: 'pedidos', id: o.id, data: { estado: 'enviado', paqueteria: 'DHL', guia: '777' }, user: como('almacen'), overrideAccess: false })
    expect(enviado.historial?.map((h: any) => h.a)).toEqual(['pendiente', 'pagado', 'preparando', 'enviado'])
    expect(enviado.historial?.at(-1)?.por).toBe('Persona almacen (Almacén)')
  })

  it('reembolsar antes de enviar devuelve existencias; después de enviar no', async () => {
    const antes = (await payload.findByID({ collection: 'productos', id: prod, overrideAccess: true })).stock
    const a = await pagado(prod)
    await payload.update({ collection: 'pedidos', id: a.id, data: { estado: 'reembolsado', notaCambio: 'Reembolso PayPal 9XX' } as never, user: como('ventas'), overrideAccess: false })
    expect((await payload.findByID({ collection: 'productos', id: prod, overrideAccess: true })).stock).toBe(antes)
    const ped = await payload.findByID({ collection: 'pedidos', id: a.id, overrideAccess: true })
    expect(ped.historial?.at(-1)).toMatchObject({ a: 'reembolsado', nota: 'Reembolso PayPal 9XX' })
    const b = await pagado(prod)
    await payload.update({ collection: 'pedidos', id: b.id, data: { estado: 'enviado', paqueteria: 'DHL', guia: '1' }, user: como('admin'), overrideAccess: false })
    await payload.update({ collection: 'pedidos', id: b.id, data: { estado: 'reembolsado' }, user: como('admin'), overrideAccess: false })
    expect((await payload.findByID({ collection: 'productos', id: prod, overrideAccess: true })).stock).toBe(antes - 1)
    expect(notificador().enviados.some((e) => e.asunto === `Reembolsamos tu pedido ${b.folio}`)).toBe(true)
  })

  it('el reembolso por webhook deja el pedido reembolsado con historial', async () => {
    const o = await crearPedido(s.almacen, s.reloj, { lineas: [{ productoId: prod, cantidad: 1 }], cliente: CLIENTE, envio: GDL })
    const id = await pagarConPayPal(s.almacen, paypal, s.reloj, o.folio)
    await capturarPayPal(s, paypal, id)
    expect(await procesarEvento(s, 'paypal', { eventoId: `R-${o.folio}`, tipo: 'pago_reembolsado', referencia: id })).toBe('reembolsado')
    const ped = await payload.findByID({ collection: 'pedidos', id: o.id, overrideAccess: true })
    expect(ped.estado).toBe('reembolsado')
    expect(ped.historial?.at(-1)?.por).toBe('PayPal')
  })

  it('ventas ve clientes pero no al personal; un cliente solo se ve a sí mismo', async () => {
    const v = await payload.find({ collection: 'usuarios', user: como('ventas'), overrideAccess: false, limit: 100 })
    expect(v.docs.some((u) => u.rol === 'cliente')).toBe(true)
    expect(v.docs.some((u) => u.rol === 'almacen')).toBe(false)
    const c = await payload.find({ collection: 'usuarios', user: como('cliente'), overrideAccess: false })
    expect(c.docs.map((u) => u.id)).toEqual([usuarios.cliente.id])
    await expect(payload.findByID({ collection: 'usuarios', id: usuarios.admin.id, user: como('cliente'), overrideAccess: false })).rejects.toThrow()
  })

  it('un cliente no ve pedidos, cupones ni bitácora, y no se sube de rol', async () => {
    await expect(payload.find({ collection: 'pedidos', user: como('cliente'), overrideAccess: false })).rejects.toThrow()
    await expect(payload.find({ collection: 'cupones', user: como('cliente'), overrideAccess: false })).rejects.toThrow()
    await expect(payload.find({ collection: 'bitacora', user: como('ventas'), overrideAccess: false })).rejects.toThrow()
    const yo = await payload.update({ collection: 'usuarios', id: usuarios.cliente.id, data: { rol: 'admin' } as never, user: como('cliente'), overrideAccess: false })
    expect(yo.rol).toBe('cliente')
  })

  it('el cliente guarda sus direcciones', async () => {
    const yo = await payload.update({
      collection: 'usuarios',
      id: usuarios.cliente.id,
      data: { direcciones: [{ alias: 'Casa', predeterminada: true, ...GDL }] } as never,
      user: como('cliente'),
      overrideAccess: false,
    })
    expect(yo.direcciones?.[0]).toMatchObject({ alias: 'Casa', estado: 'Jalisco', cp: '44100' })
  })
})

describe('bitácora, tablero y Excel', () => {
  it('registra quién cambió qué, con antes y después', async () => {
    const b = await payload.find({ collection: 'bitacora', where: { coleccion: { equals: 'productos' } }, sort: '-createdAt', overrideAccess: true })
    const mov = b.docs.find((d) => d.nombreUsuario === 'Persona almacen')
    expect(mov).toMatchObject({ accion: 'editar', rol: 'almacen' })
    expect((mov!.cambios as any).stock).toEqual([40, 39])
    const est = await payload.find({ collection: 'bitacora', where: { accion: { equals: 'cambiar_estado' } }, overrideAccess: true })
    expect(est.totalDocs).toBeGreaterThan(0)
  })

  it('el tablero cuenta ventas, estados, poco stock y más vendidos', async () => {
    const d = await datosTablero(payload)
    expect(d.semana.centavos).toBeGreaterThan(0)
    expect(d.porDia).toHaveLength(14)
    expect(d.porSemana).toHaveLength(8)
    expect(d.porEstado.enviado).toBeGreaterThan(0)
    expect(d.pocoStock.map((p) => p.nombre)).toContain('Jabón de Avena')
    expect(d.masVendidos[0]?.nombre).toBeTruthy()
    expect(d.porDia.at(-1)!.centavos).toBe(d.hoy.centavos)
  })

  it('exporta pedidos a Excel con números como números', async () => {
    const libro = new ExcelJS.Workbook()
    await libro.xlsx.load((await exportar(payload, 'pedidos')) as never)
    const h = libro.getWorksheet('Pedidos')!
    expect(h.getRow(1).getCell(1).value).toBe('Folio')
    expect(typeof h.getRow(2).getCell(13).value).toBe('number')
    expect(libro.getWorksheet('Productos vendidos')!.rowCount).toBeGreaterThan(1)
    const clientes = new ExcelJS.Workbook()
    await clientes.xlsx.load((await exportar(payload, 'clientes')) as never)
    expect(clientes.getWorksheet('Clientes')!.getRow(2).getCell(2).value).toBe('rosa@ejemplo.mx')
  })

  it('neutraliza fórmulas en las celdas de texto', () => {
    expect(seguro('=HYPERLINK("http://x")')).toBe(`'=HYPERLINK("http://x")`)
    expect(seguro('+52 33')).toBe(`'+52 33`)
    expect(seguro('Ana')).toBe('Ana')
    expect(seguro(12)).toBe(12)
  })
})
