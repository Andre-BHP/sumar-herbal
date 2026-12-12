/** Totales con cupones y envío por zona: todo se calcula en el servidor (des-002: precio, cupón y total negativo). */
import { beforeEach, describe, expect, it } from 'vitest'
import { cotizarCarrito, crearPedido, liberarVencidos } from '@/comercio/casos'
import { AlmacenMemoria } from '@/comercio/memoria'
import { calcularEnvio, cotizar, descuentoDe, validarCupon, zonaPara } from '@/comercio/reglas'
import type { ConfigEnvio, Cupon, ProductoVenta } from '@/comercio/tipos'

const AHORA = new Date('2026-12-01T12:00:00Z')
const reloj = { ahora: () => new Date(AHORA) }

const PRODUCTOS: ProductoVenta[] = [
  { id: 1, nombre: 'Tintura de Valeriana', precioCentavos: 25000, stock: 10, ventaEnLinea: true, activo: true },
  { id: 2, nombre: 'Desodorante de Coco', precioCentavos: 12000, stock: 10, ventaEnLinea: true, activo: true },
]

const ENVIO: ConfigEnvio = {
  costoCentavos: 15000,
  gratisDesdeCentavos: 150000,
  zonas: [
    { nombre: 'Zona metropolitana', estados: ['Jalisco'], costoCentavos: 8000, gratisDesdeCentavos: 60000 },
    { nombre: 'Sureste', estados: ['Yucatán', 'Quintana Roo', 'Chiapas'], costoCentavos: 22000, gratisDesdeCentavos: null },
  ],
}

const cupon = (c: Partial<Cupon>): Cupon => ({
  id: 1, codigo: 'BIENVENIDA', tipo: 'porcentaje', valor: 10, minimoCentavos: 0, desde: null, hasta: null,
  usosMaximos: null, usos: 0, usosPorCliente: null, activo: true, ...c,
})

describe('envío por zona', () => {
  it('usa la zona del estado sin importar acentos ni mayúsculas', () => {
    expect(zonaPara(ENVIO, 'yucatan')?.nombre).toBe('Sureste')
    expect(zonaPara(ENVIO, '  JALISCO ')?.nombre).toBe('Zona metropolitana')
    expect(calcularEnvio(ENVIO, 30000, 'Quintana Roo')).toBe(22000)
  })

  it('estado sin zona paga la tarifa general', () => {
    expect(zonaPara(ENVIO, 'Sonora')).toBeNull()
    expect(calcularEnvio(ENVIO, 30000, 'Sonora')).toBe(15000)
    expect(calcularEnvio(ENVIO, 30000)).toBe(15000)
  })

  it('envío gratis según el mínimo de la zona', () => {
    expect(calcularEnvio(ENVIO, 60000, 'Jalisco')).toBe(0)
    expect(calcularEnvio(ENVIO, 59999, 'Jalisco')).toBe(8000)
    expect(calcularEnvio(ENVIO, 900000, 'Chiapas')).toBe(22000)
    expect(calcularEnvio(ENVIO, 150000, 'Sonora')).toBe(0)
  })

  it('sin zonas configuradas funciona como antes', () => {
    expect(calcularEnvio({ costoCentavos: 12000, gratisDesdeCentavos: null }, 999999, 'Jalisco')).toBe(12000)
  })
})

describe('cupones: reglas', () => {
  it('porcentaje redondea hacia abajo al centavo', () => {
    expect(descuentoDe(cupon({ valor: 15 }), 33333)).toBe(4999)
  })

  it('monto fijo nunca pasa del subtotal', () => {
    expect(descuentoDe(cupon({ tipo: 'monto', valor: 50000 }), 25000)).toBe(25000)
  })

  it('porcentaje fuera de rango se acota', () => {
    expect(descuentoDe(cupon({ valor: 150 }), 10000)).toBe(10000)
    expect(descuentoDe(cupon({ valor: -20 }), 10000)).toBe(0)
  })

  it('valida vigencia, usos, mínimo y activo', () => {
    expect(() => validarCupon(cupon({ activo: false }), 1, AHORA)).toThrow(/activo/)
    expect(() => validarCupon(cupon({ desde: new Date('2026-12-02') }), 1, AHORA)).toThrow(/vigente/)
    expect(() => validarCupon(cupon({ hasta: new Date('2026-11-30') }), 1, AHORA)).toThrow(/venció/)
    expect(() => validarCupon(cupon({ usosMaximos: 3, usos: 3 }), 1, AHORA)).toThrow(/agotó/)
    expect(() => validarCupon(cupon({ usosPorCliente: 1 }), 1, AHORA, 1)).toThrow(/Ya usaste/)
    expect(() => validarCupon(cupon({ minimoCentavos: 50000 }), 49999, AHORA)).toThrow(/desde \$500/)
    expect(() => validarCupon(cupon({}), 1, AHORA)).not.toThrow()
  })

  it('cotiza: el descuento cuenta para el envío gratis de la zona', () => {
    const c = cotizar([{ productoId: 1, cantidad: 3 }], PRODUCTOS, ENVIO, { estado: 'Jalisco', cupon: cupon({ valor: 20 }), ahora: AHORA })
    expect(c).toMatchObject({ subtotalCentavos: 75000, descuentoCentavos: 15000, envioCentavos: 0, totalCentavos: 60000, zona: 'Zona metropolitana' })
    const d = cotizar([{ productoId: 1, cantidad: 3 }], PRODUCTOS, ENVIO, { estado: 'Jalisco', cupon: cupon({ valor: 21 }), ahora: AHORA })
    expect(d).toMatchObject({ descuentoCentavos: 15750, envioCentavos: 8000, totalCentavos: 67250 })
  })

  it('envío gratis por cupón', () => {
    const c = cotizar([{ productoId: 2, cantidad: 1 }], PRODUCTOS, ENVIO, { estado: 'Chiapas', cupon: cupon({ tipo: 'envio_gratis', valor: 0 }), ahora: AHORA })
    expect(c).toMatchObject({ descuentoCentavos: 0, envioCentavos: 0, totalCentavos: 12000 })
  })

  it('el total nunca queda en cero ni negativo', () => {
    const c = cotizar([{ productoId: 2, cantidad: 1 }], PRODUCTOS, ENVIO, { estado: 'Sonora', cupon: cupon({ tipo: 'monto', valor: 999999 }), ahora: AHORA })
    expect(c.totalCentavos).toBe(15000)
    expect(() =>
      cotizar([{ productoId: 2, cantidad: 1 }], PRODUCTOS, { costoCentavos: 0, gratisDesdeCentavos: null }, { cupon: cupon({ tipo: 'porcentaje', valor: 100 }), ahora: AHORA }),
    ).toThrow(/no aplica/)
  })
})

describe('cupones: pedidos', () => {
  let almacen: AlmacenMemoria
  const CLIENTE = { nombre: 'Luz Gómez', email: 'luz@ejemplo.mx', telefono: '3311122233' }
  const DIR = { calle: 'Av. Vallarta 1', colonia: 'Americana', ciudad: 'Guadalajara', estado: 'Jalisco', cp: '44100' }

  beforeEach(() => {
    almacen = new AlmacenMemoria(structuredClone(PRODUCTOS), ENVIO, [
      cupon({ id: 7, codigo: 'UNAVEZ', usosMaximos: 1 }),
      cupon({ id: 8, codigo: 'CLIENTE', usosPorCliente: 1 }),
    ])
  })

  it('código inexistente', async () => {
    await expect(cotizarCarrito(almacen, [{ productoId: 1, cantidad: 1 }], { cupon: 'NOEXISTE' }, AHORA)).rejects.toThrow(/no existe/)
  })

  it('acepta el código en minúsculas y guarda el descuento en el pedido', async () => {
    const o = await crearPedido(almacen, reloj, { lineas: [{ productoId: 1, cantidad: 1 }], cliente: CLIENTE, envio: DIR, cupon: ' unavez ' })
    expect(o).toMatchObject({ cuponCodigo: 'UNAVEZ', descuentoCentavos: 2500, envioCentavos: 8000, totalCentavos: 30500 })
    expect(almacen.cupon(7).usos).toBe(1)
  })

  it('no se canjea más veces que su límite', async () => {
    await crearPedido(almacen, reloj, { lineas: [{ productoId: 1, cantidad: 1 }], cliente: CLIENTE, envio: DIR, cupon: 'UNAVEZ' })
    await expect(
      crearPedido(almacen, reloj, { lineas: [{ productoId: 1, cantidad: 1 }], cliente: { ...CLIENTE, email: 'otra@ejemplo.mx' }, envio: DIR, cupon: 'UNAVEZ' }),
    ).rejects.toThrow(/agotó/)
    expect(almacen.cupon(7).usos).toBe(1)
    expect(almacen.stock(1)).toBe(9)
  })

  it('límite por cliente', async () => {
    await crearPedido(almacen, reloj, { lineas: [{ productoId: 2, cantidad: 1 }], cliente: CLIENTE, envio: DIR, cupon: 'CLIENTE' })
    await expect(crearPedido(almacen, reloj, { lineas: [{ productoId: 2, cantidad: 1 }], cliente: CLIENTE, envio: DIR, cupon: 'CLIENTE' })).rejects.toThrow(/Ya usaste/)
  })

  it('el apartado vencido devuelve el uso del cupón y anota el historial', async () => {
    const o = await crearPedido(almacen, reloj, { lineas: [{ productoId: 1, cantidad: 1 }], cliente: CLIENTE, envio: DIR, cupon: 'UNAVEZ' })
    expect(await liberarVencidos(almacen, { ahora: () => new Date(AHORA.getTime() + 16 * 60_000) })).toBe(1)
    expect(almacen.cupon(7).usos).toBe(0)
    const guardada = almacen.estado.ordenes.get(o.id)!
    expect(guardada.estado).toBe('cancelado')
    expect(guardada.historial.at(-1)).toMatchObject({ de: 'pendiente', a: 'cancelado', por: 'Sistema' })
  })
})
