import type { Metadata } from 'next'
import { SeguimientoPedido } from '@/tienda/componentes/SeguimientoPedido'

export const metadata: Metadata = { title: 'Rastrear pedido', description: 'Consulta el estado de tu pedido con tu folio y tu correo.', robots: { index: false } }

export default function PaginaRastrear() {
  return <SeguimientoPedido />
}
