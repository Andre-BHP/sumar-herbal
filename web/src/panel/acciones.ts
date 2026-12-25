/**
 * Cambios desde el panel. No repite reglas: el cambio pasa por `payload.update` con la persona real, así que
 * corren los mismos permisos, transiciones, existencias, correos y bitácora que en /admin.
 */
import { sql } from '@payloadcms/db-postgres'
import { commitTransaction, initTransaction, killTransaction } from 'payload'
import type { EstadoOrden } from '../comercio/tipos'
import { reqDe, type Personal } from '../servicios/personal'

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
