/** Revisa en el servidor que quien llama sea del personal con el permiso necesario (des-002, prueba 1). */
import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload, type Payload, type PayloadRequest } from 'payload'
import { puede, type Accion, type Recurso } from '../payload/permisos'

export type Personal = { payload: Payload; user: { id: number; rol: string; nombre?: string; email: string } }

export async function exigirPermiso(recurso: Recurso, accion: Accion): Promise<Personal | Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return Response.json({ detail: 'Inicia sesión en el panel' }, { status: 401 })
  if (!puede((user as { rol?: string }).rol, recurso, accion)) return Response.json({ detail: 'Tu rol no tiene permiso para esto' }, { status: 403 })
  return { payload, user: user as Personal['user'] }
}

/** Para la bitácora desde rutas de Next: un req mínimo con el usuario y los encabezados. */
export async function reqDe(p: Personal): Promise<PayloadRequest> {
  const { createLocalReq } = await import('payload')
  const req = await createLocalReq({ user: p.user as never }, p.payload)
  ;(req as { headers: Headers }).headers = await headers()
  return req
}
