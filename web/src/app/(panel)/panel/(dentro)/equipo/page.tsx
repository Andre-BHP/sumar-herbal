import type { Metadata } from 'next'
import { equipo } from '@/panel/ajustes'
import { Equipo } from '@/panel/cliente/Equipo'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: 'Equipo' }

export default async function PaginaDeEquipo() {
  const { payload, persona } = await enPanel('/panel/equipo')
  if (!permite(persona, 'personal')) return <SinPermiso />
  return <Equipo l={await equipo(payload)} yo={persona.id} ahora={new Date().toISOString()} />
}
