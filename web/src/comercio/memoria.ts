/** Almacén en memoria para pruebas del núcleo. Simula transacciones copiando el estado. */
import type { Almacen, Tx } from './puertos'
import type { ConfigEnvio, Cupon, Orden, OrdenNueva, Pago, ProductoVenta, Proveedor } from './tipos'

interface Estado {
  productos: Map<number, ProductoVenta>
  ordenes: Map<number, Orden>
  pagos: Map<number, Pago>
  eventos: Set<string>
  cupones: Map<number, Cupon>
  envio: ConfigEnvio
  sec: number
}

const clonar = <T>(x: T): T => structuredClone(x)

export class AlmacenMemoria implements Almacen {
  estado: Estado

  constructor(productos: ProductoVenta[], envio: ConfigEnvio = { costoCentavos: 12000, gratisDesdeCentavos: null }, cupones: Cupon[] = []) {
    this.estado = {
      productos: new Map(productos.map((p) => [p.id, p])),
      ordenes: new Map(),
      pagos: new Map(),
      eventos: new Set(),
      cupones: new Map(cupones.map((c) => [c.id, c])),
      envio,
      sec: 1,
    }
  }

  cupon(id: number): Cupon {
    return this.estado.cupones.get(id)!
  }

  stock(id: number): number {
    return this.estado.productos.get(id)!.stock
  }

  async transaccion<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    const copia = clonar(this.estado)
    const e = copia
    const tx: Tx = {
      productosPorIds: async (ids) => ids.map((i) => e.productos.get(i)).filter((p): p is ProductoVenta => !!p).map(clonar),
      apartar: async (id, n) => {
        const p = e.productos.get(id)
        if (!p || p.stock < n) return false
        p.stock -= n
        return true
      },
      devolver: async (id, n) => {
        const p = e.productos.get(id)
        if (p) p.stock += n
      },
      configEnvio: async () => clonar(e.envio),
      crearOrden: async (o: OrdenNueva) => {
        const orden = { ...clonar(o), id: e.sec++ }
        e.ordenes.set(orden.id, orden)
        return clonar(orden)
      },
      ordenPorFolio: async (folio) => clonar([...e.ordenes.values()].find((o) => o.folio === folio) ?? null),
      ordenPorId: async (id) => clonar(e.ordenes.get(id) ?? null),
      guardarOrden: async (o) => void e.ordenes.set(o.id, clonar(o)),
      ordenesVencidas: async (ahora) =>
        [...e.ordenes.values()].filter((o) => o.estado === 'pendiente' && o.apartadoHasta && o.apartadoHasta < ahora).map(clonar),
      pagoPorReferencia: async (prov: Proveedor, ref) => clonar([...e.pagos.values()].find((p) => p.proveedor === prov && p.referencia === ref) ?? null),
      crearPago: async (p) => {
        const pago = { ...clonar(p), id: e.sec++ }
        e.pagos.set(pago.id, pago)
        return clonar(pago)
      },
      guardarPago: async (p) => void e.pagos.set(p.id, clonar(p)),
      existeEvento: async (prov, id) => e.eventos.has(`${prov}:${id}`),
      registrarEvento: async (prov, id) => void e.eventos.add(`${prov}:${id}`),
      cuponPorCodigo: async (codigo) => clonar([...e.cupones.values()].find((c) => c.codigo === codigo) ?? null),
      usarCupon: async (id) => {
        const c = e.cupones.get(id)
        if (!c || (c.usosMaximos != null && c.usos >= c.usosMaximos)) return false
        c.usos++
        return true
      },
      devolverCupon: async (id) => {
        const c = e.cupones.get(id)
        if (c && c.usos > 0) c.usos--
      },
      usosCuponCliente: async (id, email) =>
        [...e.ordenes.values()].filter((o) => o.cuponId === id && o.cliente.email === email && o.estado !== 'cancelado').length,
    }
    const r = await fn(tx)
    this.estado = copia
    return r
  }
}
