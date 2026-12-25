/** Lo común de las rutas /api/panel: mismo origen, permiso, datos válidos y errores que se entienden. */
import { NextResponse } from 'next/server'
import { APIError } from 'payload'
import { ErrorDominio } from '../comercio/errores'
import { manejar } from '../servicios/http'
import { exigirPermiso, type Personal } from '../servicios/personal'
import type { Accion, Recurso } from '../payload/permisos'

/** Una petición que cambia algo solo se acepta desde esta misma página. */
export function mismoSitio(req: Request): boolean {
  const o = req.headers.get('origin')
  if (!o) return false
  try {
    return new URL(o).host === (req.headers.get('x-forwarded-host') ?? req.headers.get('host'))
  } catch {
    return false
  }
}

export function accion(recurso: Recurso, que: Accion, fn: (p: Personal, datos: unknown) => Promise<unknown>) {
  return (req: Request) =>
    manejar(async () => {
      if (!mismoSitio(req)) return NextResponse.json({ detail: 'La petición no viene de esta página' }, { status: 403 })
      const p = await exigirPermiso(recurso, que)
      if (p instanceof Response) return p
      try {
        return await fn(p, await req.json().catch(() => null))
      } catch (e) {
        // Los hooks de Payload hablan con APIError; su mensaje ya está escrito para la persona.
        if (e instanceof APIError && e.isPublic) return NextResponse.json({ detail: e.message }, { status: e.status })
        if (e instanceof ErrorDominio) return NextResponse.json({ detail: e.message }, { status: e.codigo })
        throw e
      }
    })
}
