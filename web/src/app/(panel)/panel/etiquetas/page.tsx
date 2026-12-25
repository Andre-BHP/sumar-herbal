import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { detallePedido, paqueteriaHabitual } from '@/panel/datos'
import { enPanel, permite } from '@/panel/sesion'
import { Etiqueta } from '@/panel/impresion/Etiqueta'
import s from '@/panel/impresion/impresion.module.css'
import { Imprimir } from '@/panel/impresion/Imprimir'

export const metadata: Metadata = { title: 'Etiquetas de envío' }

/** Una o varias etiquetas, una por hoja. */
export default async function PaginaEtiquetas({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const ids = [...new Set(String((await searchParams).ids ?? '').split(',').filter((x) => /^\d{1,9}$/.test(x)).map(Number))].slice(0, 50)
  const { payload, persona } = await enPanel(`/panel/etiquetas?ids=${ids.join(',')}`)
  if (!permite(persona, 'pedidos') || !ids.length) notFound()
  const [habitual, ...l] = await Promise.all([paqueteriaHabitual(payload), ...ids.map((id) => detallePedido(payload, id, { pago: false }))])
  return (
    <main className={s.hoja}>
      <h1 className={s.oculto}>Etiquetas de envío</h1>
      <Imprimir />
      {l.map((p) => p && <Etiqueta key={p.id} p={p} habitual={habitual} />)}
    </main>
  )
}
