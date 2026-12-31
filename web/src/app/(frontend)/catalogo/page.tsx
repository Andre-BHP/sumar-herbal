import type { Metadata } from 'next'
import { listarPrincipales } from '@/servicios/catalogo'
import { Catalogo } from '@/tienda/componentes/Catalogo'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Catálogo de productos naturistas',
  description: 'Microdosis, tinturas 13+1, extractos de CBD, aromaterapia y cuidado personal. Compra en línea con envío a todo México.',
  alternates: { canonical: '/catalogo' },
}

// Al entrar directo a una línea, su franja aparta el lugar antes de que arranque React: nada brinca.
const APARTA = `try{var l=new URLSearchParams(location.search).get("linea");if(l)document.documentElement.dataset.linea=l}catch(e){}`

export default async function PaginaCatalogo() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: APARTA }} />
      <Catalogo productos={await listarPrincipales()} />
    </>
  )
}
