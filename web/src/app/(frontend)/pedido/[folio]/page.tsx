import type { Metadata } from 'next'
import { SeguimientoPedido } from '@/tienda/componentes/SeguimientoPedido'

export const metadata: Metadata = { title: 'Tu pedido', robots: { index: false } }

export default async function PaginaPedido({ params }: { params: Promise<{ folio: string }> }) {
  return <SeguimientoPedido folio={(await params).folio} />
}
