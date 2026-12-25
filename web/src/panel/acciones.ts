/**
 * Cambios desde el panel. No repite reglas: el cambio pasa por `payload.update` con la persona real, así que
 * corren los mismos permisos, transiciones, existencias, correos y bitácora que en /admin.
 */
import { sql } from '@payloadcms/db-postgres'
import { commitTransaction, initTransaction, killTransaction } from 'payload'
import type { EstadoOrden } from '../comercio/tipos'
import { ErrorDominio } from '../comercio/errores'
import { reqDe, type Personal } from '../servicios/personal'
import { iso, n } from './datos'

export interface Cambio {
  id: number
  /** Estado que la persona tenía en pantalla: si ya no es ese, otra persona lo movió y no se pisa. */
  de: EstadoOrden
}
export interface Resultado {
  hechos: number[]
  /** Pedidos que ya estaban en otro estado cuando llegó el cambio. */
  movidos: { id: number; folio: string; estado: EstadoOrden }[]
}

export async function cambiarEstados(
  p: Personal,
  cambios: Cambio[],
  a: EstadoOrden,
  datos: { paqueteria?: string; guia?: string; nota?: string } = {},
): Promise<Resultado> {
  const r: Resultado = { hechos: [], movidos: [] }
  for (const c of cambios) {
    const req = await reqDe(p)
    const mia = await initTransaction(req)
    try {
      const bd = (p.payload.db as any).sessions?.[(await req.transactionID) as string]?.db ?? (p.payload.db as any).drizzle
      // El candado hace esperar a otra ventana que quiera mover el mismo pedido al mismo tiempo.
      const q = await bd.execute(sql`SELECT folio, estado FROM pedidos WHERE id = ${c.id} FOR UPDATE`)
      const f = (q.rows ?? q)[0] as { folio: string; estado: EstadoOrden } | undefined
      if (f && f.estado === c.de) {
        await p.payload.update({
          collection: 'pedidos',
          id: c.id,
          data: { estado: a, ...(a === 'enviado' ? { paqueteria: datos.paqueteria?.trim(), guia: datos.guia?.trim() } : {}), notaCambio: datos.nota?.trim() || undefined } as never,
          req,
          overrideAccess: false,
          depth: 0,
        })
        r.hechos.push(c.id)
      } else if (f) r.movidos.push({ id: c.id, folio: f.folio, estado: f.estado })
      if (mia) await commitTransaction(req)
    } catch (e) {
      if (mia) await killTransaction(req)
      throw e
    }
  }
  return r
}

/** Corre `fn` en una transacción con la fila bloqueada: dos ventanas no se pisan. */
async function conCandado<T>(p: Personal, tabla: 'productos', id: number, fn: (fila: Record<string, any>, req: Awaited<ReturnType<typeof reqDe>>) => Promise<T>): Promise<T> {
  const req = await reqDe(p)
  const mia = await initTransaction(req)
  try {
    const bd = (p.payload.db as any).sessions?.[(await req.transactionID) as string]?.db ?? (p.payload.db as any).drizzle
    const q = await bd.execute(sql`SELECT * FROM ${sql.raw(tabla)} WHERE id = ${id} FOR UPDATE`)
    const f = (q.rows ?? q)[0]
    if (!f) throw new YaNoEsta('Ese producto ya no existe')
    const r = await fn(f, req)
    if (mia) await commitTransaction(req)
    return r
  } catch (e) {
    if (mia) await killTransaction(req)
    throw e
  }
}
class YaNoEsta extends ErrorDominio {
  override readonly codigo = 404
}
class Cambio409 extends ErrorDominio {
  override readonly codigo = 409
}

/** Precio o existencias desde la lista. Si se vendió algo o alguien lo cambió mientras tanto, se dice y no se pisa. */
export const cambiarCampo = (p: Personal, d: { id: number; campo: 'precio' | 'stock'; de: number; a: number }): Promise<{ valor: number; cambio: boolean }> =>
  conCandado(p, 'productos', d.id, async (f, req) => {
    const ahora = n(f[d.campo])
    if (ahora !== d.de) return { valor: ahora, cambio: false }
    await p.payload.update({ collection: 'productos', id: d.id, data: { [d.campo]: d.a }, req, overrideAccess: false, depth: 0 })
    return { valor: d.a, cambio: true }
  })

export async function guardarProducto(p: Personal, id: number | null, version: string | null, data: Record<string, unknown>, habia?: number | null): Promise<{ id: number; version: string }> {
  if (id === null) {
    const d = await p.payload.create({ collection: 'productos', data: data as never, req: await reqDe(p), overrideAccess: false, depth: 0 })
    return { id: d.id as number, version: iso(d.updatedAt) }
  }
  return conCandado(p, 'productos', id, async (f, req) => {
    if ((version && iso(f.updated_at) !== version) || (habia != null && n(f.stock) !== habia)) throw new Cambio409('Alguien más guardó este producto o se vendió una pieza mientras lo editabas. Revisa cómo quedó y vuelve a guardar.')
    const d = await p.payload.update({ collection: 'productos', id, data: data as never, req, overrideAccess: false, depth: 0 })
    return { id, version: iso(d.updatedAt) }
  })
}

/** Deja una línea en el orden pedido. Solo se guardan los que cambian de lugar. */
export async function ordenar(p: Personal, linea: string, ids: number[]): Promise<{ movidos: number }> {
  const { docs } = await p.payload.find({ collection: 'productos', where: { linea: { equals: linea } }, limit: 0, pagination: false, depth: 0, select: { posicion: true }, overrideAccess: true })
  if (docs.length !== ids.length || docs.some((d) => !ids.includes(d.id as number))) throw new Cambio409('La lista cambió mientras la acomodabas. Vuelve a cargarla.')
  const req = await reqDe(p)
  const mia = await initTransaction(req)
  let movidos = 0
  try {
    for (const [k, id] of ids.entries()) {
      if (docs.find((d) => d.id === id)!.posicion === k + 1) continue
      await p.payload.update({ collection: 'productos', id, data: { posicion: k + 1 }, req, overrideAccess: false, depth: 0 })
      movidos++
    }
    if (mia) await commitTransaction(req)
  } catch (e) {
    if (mia) await killTransaction(req)
    throw e
  }
  return { movidos }
}
