/** Quién está usando el panel. Se revisa en el servidor en cada pantalla y en cada acción. */
import config from '@payload-config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { getPayload, type Payload } from 'payload'
import { esPersonal, puede, type Accion, type Recurso, type Rol } from '../payload/permisos'
import type { Persona } from './tipos'

export const sesion = cache(async (): Promise<{ payload: Payload; persona: Persona | null }> => {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const u = user as { id: number; rol?: string; nombre?: string; email: string } | null
  if (!u || !esPersonal(u.rol)) return { payload, persona: null }
  return { payload, persona: { id: u.id, nombre: u.nombre || u.email.split('@')[0], rol: u.rol as Rol } }
})

/** Para las pantallas: sin sesión manda a Entrar y regresa después a donde iba. */
export async function enPanel(aqui: string): Promise<{ payload: Payload; persona: Persona }> {
  const { payload, persona } = await sesion()
  if (!persona) redirect(`/panel/entrar?ir=${encodeURIComponent(aqui)}`)
  return { payload, persona }
}

export const permite = (p: Persona, r: Recurso, a: Accion = 'leer') => puede(p.rol, r, a)
