import type { Metadata } from 'next'
import { Hoy } from '@/panel/Hoy'
import { datosHoy, paqueteriaHabitual } from '@/panel/datos'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: { absolute: 'Hoy | Panel de Sumar Herbal' } }

export default async function PaginaHoy() {
  const { payload, persona } = await enPanel('/panel')
  const ahora = new Date()
  const [d, habitual] = await Promise.all([datosHoy(payload, { ahora, movimientos: permite(persona, 'bitacora') }), paqueteriaHabitual(payload)])
  return <Hoy d={d} habitual={habitual} ahora={ahora.toISOString()} />
}
