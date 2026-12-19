import type { Metadata } from 'next'
import { Checkout } from '@/tienda/componentes/Checkout'

export const metadata: Metadata = { title: 'Finalizar compra', robots: { index: false } }

/** Pago de la demostración estática: sin sesión ni servidor, nunca cobra. */
export default function PaginaCheckout() {
  return <Checkout usuario={null} />
}
