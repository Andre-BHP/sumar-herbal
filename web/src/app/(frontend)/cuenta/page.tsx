import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Cuenta } from '@/tienda/componentes/Cuenta'

export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false } }

export default function PaginaCuenta() {
  return (
    <Suspense>
      <Cuenta />
    </Suspense>
  )
}
