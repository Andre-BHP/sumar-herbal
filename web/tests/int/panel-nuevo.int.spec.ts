/** Panel nuevo sobre PostgreSQL: dos ventanas a la vez, permisos por rol en la acción misma y búsqueda. */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { capturarPayPal, crearPedido, pagarConPayPal, type Servicios } from '@/comercio/casos'
import { cambiarCampo, cambiarEstados, guardarProducto, ordenar } from '@/panel/acciones'
import { bitacora, cupones, equipo, guardarCupon, guardarIntegrante, guardarTarifas, tarifas } from '@/panel/ajustes'
import { buscarTodo, detalleCliente, fichaProducto, paginaClientes, paginaProductos, vitrina } from '@/panel/catalogo'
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
  const { docs } = await payload.find({ collection: 'pedidos', where: { 'cliente.email': { equals: 'lucia@ejemplo.mx' } }, limit: 0, pagination: false, depth: 0, overrideAccess: true })
  await payload.delete({ collection: 'pagos', where: { pedido: { in: docs.map((d) => d.id) } }, overrideAccess: true })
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

describe('productos', () => {
  it('precio y existencias: guarda, respeta lo que cambió otra persona y lo anota', async () => {
    const hay = await quedan()
    expect(await cambiarCampo(quien('almacen'), { id: prod, campo: 'stock', de: hay, a: 41 })).toEqual({ valor: 41, cambio: true })
    // La otra ventana todavía veía el número de antes.
    expect(await cambiarCampo(quien('admin'), { id: prod, campo: 'stock', de: hay, a: 99 })).toEqual({ valor: 41, cambio: false })
    expect(await quedan()).toBe(41)
    const b = await payload.find({ collection: 'bitacora', where: { coleccion: { equals: 'productos' }, accion: { equals: 'editar' } }, sort: '-id', limit: 1, overrideAccess: true })
    expect(b.docs[0]).toMatchObject({ nombreUsuario: 'Nueva almacen', cambios: { stock: [hay, 41] } })
    await expect(cambiarCampo(quien('ventas'), { id: prod, campo: 'precio', de: 180, a: 1 })).rejects.toThrow()
  })

  it('dos ventanas a la vez con el mismo número: solo una lo cambia', async () => {
    const r = await Promise.all([1, 2, 3].map((k) => cambiarCampo(quien('admin'), { id: prod, campo: 'stock', de: 41, a: 50 + k })))
    expect(r.filter((x) => x.cambio)).toHaveLength(1)
    expect(await quedan()).toBe(r.find((x) => x.cambio)!.valor)
  })

  it('la ficha no pisa lo que otra persona guardó ni una venta en curso', async () => {
    const f = (await fichaProducto(payload, prod))!
    const g = await guardarProducto(quien('admin'), prod, f.version, { presentacion: 'Gotero 30 ml' })
    await expect(guardarProducto(quien('almacen'), prod, f.version, { nombre: 'Otro nombre' })).rejects.toThrow(/Alguien más/)
    await expect(guardarProducto(quien('admin'), prod, g.version, { stock: 5 }, f.stock + 1)).rejects.toThrow(/se vendió/)
    expect(await fichaProducto(payload, prod)).toMatchObject({ nombre: 'Tintura de Toronjil', presentacion: 'Gotero 30 ml', stock: f.stock })
    await expect(guardarProducto(quien('ventas'), null, null, { nombre: 'No debe', linea: 'Tinturas', precio: 10, stock: 1 })).rejects.toThrow()
  })

  it('filtros, búsqueda sin acentos y orden de la vitrina', async () => {
    const n = await guardarProducto(quien('admin'), null, null, { nombre: 'Tintura de Árnica prueba', linea: 'Tinturas', precio: 90, stock: 2, stockMinimo: 5 })
    expect((await paginaProductos(payload, { filtro: 'poco' })).filas.map((p) => p.id)).toContain(n.id)
    expect((await paginaProductos(payload, { filtro: 'todos', q: 'arnica PRUEBA' })).filas.map((p) => p.id)).toEqual([n.id])
    expect((await paginaProductos(payload, { filtro: 'todos', q: '%' })).total).toBe(0)
    const antes = (await vitrina(payload, 'Tinturas')).map((p) => p.id)
    const al = [...antes].reverse()
    await ordenar(quien('almacen'), 'Tinturas', al)
    expect((await vitrina(payload, 'Tinturas')).map((p) => p.id)).toEqual(al)
    await expect(ordenar(quien('almacen'), 'Tinturas', al.slice(1))).rejects.toThrow(/cambió/)
    await expect(ordenar(quien('ventas'), 'Tinturas', antes)).rejects.toThrow()
    await payload.delete({ collection: 'productos', id: n.id, overrideAccess: true })
  })
})

describe('clientes y buscador', () => {
  it('junta las compras de un correo aunque no tenga cuenta, y solo cuenta lo pagado', async () => {
    await nuevo('Lucía Peña', 1)
    const l = await paginaClientes(payload, { q: 'pena' })
    const c = l.filas.find((x) => x.nombre === 'Lucía Peña')!
    expect(c).toMatchObject({ cuenta: false, telefono: '3398760011' })
    // La clave va en la dirección: no puede llevar el correo.
    expect(c.clave).toMatch(/^p\d+$/)
    const d = (await detalleCliente(payload, c.clave))!
    expect(d.email).toBe('lucia@ejemplo.mx')
    expect(d.pedidos).toBe(c.pedidos)
    expect(d.lleva[0].id).toBe(prod)
    expect((await paginaClientes(payload, { q: '33 9876' })).filas.map((x) => x.clave)).toContain(c.clave)
    expect(await detalleCliente(payload, "p1' OR 1=1")).toBeNull()
  })

  it('almacén busca pedidos y productos, no clientes', async () => {
    const a = await buscarTodo(payload, 'lucia', { clientes: false })
    expect(a.pedidos.length).toBeGreaterThan(0)
    expect(a.clientes).toEqual([])
    expect((await buscarTodo(payload, 'lucia', { clientes: true })).clientes.length).toBeGreaterThan(0)
    expect((await buscarTodo(payload, 'toronjil', { clientes: false })).productos.map((p) => p.id)).toContain(prod)
    expect(await buscarTodo(payload, 'l', { clientes: true })).toEqual({ pedidos: [], productos: [], clientes: [] })
  })
})

describe('cupones, envíos, equipo y bitácora', () => {
  const vale = { codigo: 'PANEL15', tipo: 'porcentaje', valor: 15, minimo: 0, usosMaximos: null, usosPorCliente: 1, desde: null, hasta: null, activo: true }
  it('cupones: no repite código, respeta el rol y cuenta lo descontado', async () => {
    const { id } = await guardarCupon(quien('ventas'), null, vale)
    await expect(guardarCupon(quien('admin'), null, vale)).rejects.toThrow('Ya hay un cupón PANEL15')
    await expect(guardarCupon(quien('almacen'), id, { activo: false })).rejects.toThrow()
    await guardarCupon(quien('ventas'), id, { ...vale, activo: false })
    expect((await cupones(payload)).find((c) => c.id === id)).toMatchObject({ codigo: 'PANEL15', valor: 15, activo: false, usos: 0, descontadoCentavos: 0 })
    await payload.delete({ collection: 'cupones', id, overrideAccess: true })
  })
  it('envíos: solo administración los cambia y quedan como se guardaron', async () => {
    const antes = await tarifas(payload)
    const nuevas = { costo: 130, gratisDesde: null, paqueteria: 'DHL', zonas: [{ nombre: 'Centro', costo: 70, gratisDesde: 800, estados: ['Jalisco', 'Colima'] }] }
    await expect(guardarTarifas(quien('ventas'), nuevas)).rejects.toThrow()
    await guardarTarifas(quien('admin'), nuevas)
    expect(await tarifas(payload)).toEqual(nuevas)
    await guardarTarifas(quien('admin'), antes)
  })
  it('equipo: solo administración; nadie se quita su propio rol; quitar deja la cuenta', async () => {
    const otra = { nombre: 'Rosa', email: 'rosa@nuevo.mx', clave: 'segura-12345', rol: 'almacen' as const }
    await expect(guardarIntegrante(quien('ventas'), null, otra)).rejects.toThrow()
    const { id } = await guardarIntegrante(quien('admin'), null, otra)
    await expect(guardarIntegrante(quien('admin'), null, otra)).rejects.toThrow('ya tiene cuenta')
    await expect(guardarIntegrante(quien('admin'), gente.admin.id, { nombre: 'Yo', rol: 'ventas' })).rejects.toThrow('No puedes quitarte')
    await guardarIntegrante(quien('admin'), id, { nombre: 'Rosa', rol: 'cliente' })
    expect((await equipo(payload)).some((u) => u.id === id)).toBe(false)
    expect((await payload.findByID({ collection: 'usuarios', id, overrideAccess: true })).rol).toBe('cliente')
  })
  it('bitácora: por persona y por parte, sin contraseñas', async () => {
    const d = await bitacora(payload, { quien: gente.admin.id, de: 'usuarios' })
    expect(d.filas.length).toBeGreaterThan(1)
    expect(d.filas.every((m) => m.coleccion === 'usuarios' && m.quien === 'Nueva admin')).toBe(true)
    expect(JSON.stringify(d)).not.toContain('segura-12345')
    expect((await bitacora(payload, { pagina: 9999 })).filas.length).toBeGreaterThan(0)
  })
})
