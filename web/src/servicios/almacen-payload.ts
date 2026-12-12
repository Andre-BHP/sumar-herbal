/**
 * Adaptador del núcleo de comercio sobre Payload y PostgreSQL.
 * Todo corre dentro de una transacción; el stock se aparta con SQL atómico
 * (UPDATE ... WHERE stock >= n) y las órdenes se bloquean con SELECT ... FOR UPDATE.
 */
import { sql } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload, type PayloadRequest } from 'payload'
import type { Almacen, Tx } from '../comercio/puertos'
import type { ConfigEnvio, EstadoOrden, Orden, Pago, ProductoVenta, Proveedor } from '../comercio/tipos'
import { pesosACentavos } from '../comercio/reglas'

type Doc = Record<string, any>

const INTERNO = { interno: true }

async function db(payload: Payload, req?: Partial<PayloadRequest>) {
  const adaptador = payload.db as any
  if (req?.transactionID) return adaptador.sessions[await req.transactionID]?.db ?? adaptador.drizzle
  return adaptador.drizzle
}

export async function apartarSQL(payload: Payload, req: Partial<PayloadRequest>, productoId: number, cantidad: number): Promise<boolean> {
  const r = await (await db(payload, req)).execute(
    sql`UPDATE productos SET stock = stock - ${cantidad}, updated_at = now() WHERE id = ${productoId} AND stock >= ${cantidad} RETURNING id`,
  )
  return (r.rows ?? r).length === 1
}

export async function devolverStockSQL(payload: Payload, req: Partial<PayloadRequest>, productoId: number, cantidad: number): Promise<void> {
  await (await db(payload, req)).execute(sql`UPDATE productos SET stock = stock + ${cantidad}, updated_at = now() WHERE id = ${productoId}`)
}

const fecha = (v: unknown): Date | null => (v ? new Date(v as string) : null)
const iso = (d: Date | null) => (d ? d.toISOString() : null)
const idDe = (v: unknown): number => (typeof v === 'object' && v ? (v as Doc).id : (v as number))

export function docAOrden(d: Doc): Orden {
  return {
    id: d.id,
    folio: d.folio,
    usuarioId: d.usuario ? idDe(d.usuario) : null,
    cliente: { nombre: d.cliente?.nombre, email: d.cliente?.email, telefono: d.cliente?.telefono },
    envio: {
      calle: d.envio?.calle, colonia: d.envio?.colonia, ciudad: d.envio?.ciudad,
      estado: d.envio?.estado, cp: d.envio?.cp, referencias: d.envio?.referencias ?? '',
    },
    items: (d.items ?? []).map((i: Doc) => ({ productoId: idDe(i.producto), nombre: i.nombre, precioUnitarioCentavos: i.precioUnitarioCentavos, cantidad: i.cantidad })),
    subtotalCentavos: d.subtotalCentavos,
    envioCentavos: d.envioCentavos,
    totalCentavos: d.totalCentavos,
    estado: d.estado as EstadoOrden,
    paqueteria: d.paqueteria ?? null,
    guia: d.guia ?? null,
    notas: d.notas ?? null,
    apartadoHasta: fecha(d.apartadoHasta),
    stockLiberado: !!d.stockLiberado,
    creadoEn: fecha(d.createdAt) ?? new Date(),
    pagadoEn: fecha(d.pagadoEn),
    enviadoEn: fecha(d.enviadoEn),
  }
}

function ordenADoc(o: Omit<Orden, 'id'>): Doc {
  return {
    folio: o.folio,
    usuario: o.usuarioId ?? null,
    cliente: o.cliente,
    envio: o.envio,
    items: o.items.map((i) => ({ producto: i.productoId, nombre: i.nombre, precioUnitarioCentavos: i.precioUnitarioCentavos, cantidad: i.cantidad })),
    subtotalCentavos: o.subtotalCentavos,
    envioCentavos: o.envioCentavos,
    totalCentavos: o.totalCentavos,
    estado: o.estado,
    paqueteria: o.paqueteria,
    guia: o.guia,
    notas: o.notas,
    apartadoHasta: iso(o.apartadoHasta),
    stockLiberado: o.stockLiberado,
    pagadoEn: iso(o.pagadoEn),
    enviadoEn: iso(o.enviadoEn),
  }
}

const docAPago = (d: Doc): Pago => ({
  id: d.id, ordenId: idDe(d.pedido), proveedor: d.proveedor, referencia: d.referencia, montoCentavos: d.montoCentavos,
  moneda: d.moneda, estado: d.estado, capturaId: d.capturaId ?? null, detalle: d.detalle ?? null,
})

export class AlmacenPayload implements Almacen {
  constructor(private payload: Payload) {}

  async transaccion<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    const payload = this.payload
    const req = await createLocalReq({}, payload)
    const tid = await payload.db.beginTransaction()
    if (tid) req.transactionID = tid
    const base = { req, overrideAccess: true, context: INTERNO, depth: 0 } as const

    const bloquearOrden = async (campo: 'folio' | 'id', valor: string | number) => {
      const d = await db(payload, req)
      if (campo === 'folio') await d.execute(sql`SELECT id FROM pedidos WHERE folio = ${valor} FOR UPDATE`)
      else await d.execute(sql`SELECT id FROM pedidos WHERE id = ${valor} FOR UPDATE`)
    }

    const tx: Tx = {
      async productosPorIds(ids) {
        if (!ids.length) return []
        const r = await payload.find({ ...base, collection: 'productos', where: { id: { in: ids } }, limit: ids.length, pagination: false })
        return r.docs.map(
          (p: Doc): ProductoVenta => ({ id: p.id, nombre: p.nombre, precioCentavos: pesosACentavos(p.precio), stock: p.stock, ventaEnLinea: !!p.ventaEnLinea, activo: !!p.activo }),
        )
      },
      apartar: (id, n) => apartarSQL(payload, req, id, n),
      devolver: (id, n) => devolverStockSQL(payload, req, id, n),
      async configEnvio(): Promise<ConfigEnvio> {
        const g = (await payload.findGlobal({ slug: 'envio', req, depth: 0 })) as Doc
        return {
          costoCentavos: pesosACentavos(g?.costo ?? 120),
          gratisDesdeCentavos: g?.gratisDesde == null ? null : pesosACentavos(g.gratisDesde),
        }
      },
      async crearOrden(o) {
        const d = await payload.create({ ...base, collection: 'pedidos', data: ordenADoc(o) as never })
        return docAOrden(d as Doc)
      },
      async ordenPorFolio(folio, bloquear) {
        if (bloquear) await bloquearOrden('folio', folio)
        const r = await payload.find({ ...base, collection: 'pedidos', where: { folio: { equals: folio } }, limit: 1 })
        return r.docs[0] ? docAOrden(r.docs[0] as Doc) : null
      },
      async ordenPorId(id, bloquear) {
        if (bloquear) await bloquearOrden('id', id)
        const r = await payload.find({ ...base, collection: 'pedidos', where: { id: { equals: id } }, limit: 1 })
        return r.docs[0] ? docAOrden(r.docs[0] as Doc) : null
      },
      async guardarOrden(o) {
        const { folio: _f, items: _i, cliente: _c, envio: _e, ...resto } = ordenADoc(o)
        await payload.update({ ...base, collection: 'pedidos', id: o.id, data: resto as never })
      },
      async ordenesVencidas(ahora) {
        const r = await payload.find({
          ...base,
          collection: 'pedidos',
          where: { and: [{ estado: { equals: 'pendiente' } }, { apartadoHasta: { less_than: ahora.toISOString() } }] },
          limit: 100,
        })
        return r.docs.map((d) => docAOrden(d as Doc))
      },
      async pagoPorReferencia(proveedor: Proveedor, referencia) {
        const r = await payload.find({ ...base, collection: 'pagos', where: { clave: { equals: `${proveedor}:${referencia}` } }, limit: 1 })
        return r.docs[0] ? docAPago(r.docs[0] as Doc) : null
      },
      async crearPago(p) {
        const d = await payload.create({
          ...base,
          collection: 'pagos',
          data: { pedido: p.ordenId, proveedor: p.proveedor, referencia: p.referencia, clave: `${p.proveedor}:${p.referencia}`, montoCentavos: p.montoCentavos, moneda: p.moneda, estado: p.estado, capturaId: p.capturaId, detalle: p.detalle } as never,
        })
        return docAPago(d as Doc)
      },
      async guardarPago(p) {
        await payload.update({ ...base, collection: 'pagos', id: p.id, data: { estado: p.estado, capturaId: p.capturaId, detalle: p.detalle } as never })
      },
      async existeEvento(proveedor, eventoId) {
        const r = await payload.count({ ...base, collection: 'eventos-webhook', where: { clave: { equals: `${proveedor}:${eventoId}` } } })
        return r.totalDocs > 0
      },
      async registrarEvento(proveedor, eventoId, tipo) {
        await payload.create({ ...base, collection: 'eventos-webhook', data: { clave: `${proveedor}:${eventoId}`, tipo } as never })
      },
    }

    try {
      const r = await fn(tx)
      if (tid) await payload.db.commitTransaction(tid)
      return r
    } catch (e) {
      if (tid) await payload.db.rollbackTransaction(tid)
      throw e
    }
  }
}
