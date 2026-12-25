/** Comprobante de compra listo para imprimir. Solo el personal con permiso de leer pedidos; se revisa en el servidor. */
import { notFound, redirect } from 'next/navigation'
import { detallePedido } from '@/panel/datos'
import { Comprobante } from '@/panel/impresion/Comprobante'
import { Imprimir } from '@/panel/impresion/Imprimir'
import s from '@/panel/impresion/impresion.module.css'
import { enPanel, permite } from '@/panel/sesion'

export default async function PaginaImpresion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ doc?: string }> }) {
  const { id } = await params
  if (!/^\d{1,9}$/.test(id)) notFound()
  // La etiqueta tiene su propia hoja, que también imprime varias.
  if ((await searchParams).doc === 'guia') redirect(`/panel/etiquetas?ids=${id}`)
  const { payload, persona } = await enPanel(`/panel/pedido/${id}?doc=comprobante`)
  if (!permite(persona, 'pedidos')) notFound()
  const p = await detallePedido(payload, Number(id), { pago: false })
  if (!p) notFound()
  return (
    <main className={s.hoja}>
      <Imprimir />
      <Comprobante p={p} />
    </main>
  )
}
