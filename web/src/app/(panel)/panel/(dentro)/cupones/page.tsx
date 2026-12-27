import type { Metadata } from 'next'
import { cupones } from '@/panel/ajustes'
import { Anuncia, Cupones } from '@/panel/cliente/Cupones'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: 'Cupones' }

async function Contenido() {
  const { payload, persona } = await enPanel('/panel/cupones')
  if (!permite(persona, 'cupones')) return <SinPermiso />
  return <Cupones l={await cupones(payload)} edita={permite(persona, 'cupones', 'editar')} ahora={new Date().toISOString()} />
}

export default function PaginaDeCupones() {
  return (
    <>
      <Anuncia />
      <Contenido />
    </>
  )
}
