import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { Checkout } from '@/tienda/componentes/Checkout'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Finalizar compra', robots: { index: false } }

export default async function PaginaCheckout() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const u = user as { nombre?: string; email?: string; telefono?: string | null } | null
  return <Checkout usuario={u ? { nombre: u.nombre ?? '', email: u.email ?? '', telefono: u.telefono ?? '' } : null} />
}
