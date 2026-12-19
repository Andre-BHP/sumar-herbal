'use client'
/** /pedido/?folio=… de la demostración estática (en la tienda real es /pedido/[folio]). */
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { SeguimientoPedido } from '@/tienda/componentes/SeguimientoPedido'

function Pedido() {
  const folio = useSearchParams().get('folio') ?? undefined
  return <SeguimientoPedido key={folio} folio={folio} />
}

export default function PaginaPedido() {
  return (
    <Suspense>
      <Pedido />
    </Suspense>
  )
}
