import type { Metadata } from 'next'
import { cupones } from '@/panel/ajustes'
import { Cupones } from '@/panel/cliente/Cupones'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: 'Cupones' }

export default async function PaginaDeCupones() {
  const { payload, persona } = await enPanel('/panel/cupones')
  if (!permite(persona, 'cupones')) return <SinPermiso />
  return <Cupones l={await cupones(payload)} edita={permite(persona, 'cupones', 'editar')} ahora={new Date().toISOString()} />
}
