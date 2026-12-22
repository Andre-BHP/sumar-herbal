import type { Metadata } from 'next'
import { Suspense } from 'react'
import { listarPrincipales } from '@/servicios/catalogo'
import { Catalogo, CatalogoVista } from '@/tienda/componentes/Catalogo'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Catálogo de productos naturistas',
  description: 'Microdosis, tinturas 13+1, extractos de CBD, aromaterapia y cuidado personal. Compra en línea con envío a todo México.',
  alternates: { canonical: '/catalogo' },
}

export default async function PaginaCatalogo() {
  const productos = await listarPrincipales()
  return (
    <Suspense fallback={<CatalogoVista productos={productos} />}>
      <Catalogo productos={productos} />
    </Suspense>
  )
}
