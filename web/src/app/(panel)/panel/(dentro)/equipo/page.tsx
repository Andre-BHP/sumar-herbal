import type { Metadata } from 'next'
import { equipo } from '@/panel/ajustes'
import { Anuncia, Equipo } from '@/panel/cliente/Equipo'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: 'Equipo' }

async function Contenido() {
  const { payload, persona } = await enPanel('/panel/equipo')
  if (!permite(persona, 'personal')) return <SinPermiso />
  return <Equipo l={await equipo(payload)} yo={persona.id} ahora={new Date().toISOString()} />
}

export default function PaginaDeEquipo() {
  return (
    <>
      <Anuncia />
      <Contenido />
    </>
  )
}
