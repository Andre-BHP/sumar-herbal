import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { Checkout, type DireccionGuardada } from '@/tienda/componentes/Checkout'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Finalizar compra', robots: { index: false } }

export default async function PaginaCheckout() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const u = user as { id: number; nombre?: string; email?: string; telefono?: string | null; direcciones?: DireccionGuardada[] | null } | null
  return (
    <Checkout
      usuario={
        u
          ? {
              id: Number(u.id),
              nombre: u.nombre ?? '',
              email: u.email ?? '',
              telefono: u.telefono ?? '',
              direcciones: (u.direcciones ?? []).map(({ alias, predeterminada, calle, colonia, ciudad, estado, cp, referencias }) => ({ alias, predeterminada, calle, colonia, ciudad, estado, cp, referencias })),
            }
          : null
      }
    />
  )
}
