import type { Metadata } from 'next'
import { listarPrincipales } from '@/servicios/catalogo'
import { LINEAS_SOL } from '@/sol/vestir'
import { Catalogo } from '@/tienda/componentes/Catalogo'

export const revalidate = 300

export const metadata: Metadata = {
  title: 'Catálogo de productos naturistas',
  description: 'Microdosis, tinturas 13+1, extractos de CBD, aromaterapia y cuidado personal. Compra en línea con envío a todo México.',
  alternates: { canonical: '/catalogo' },
}

// Al entrar directo a una línea, su hoja y sus productos ya salen antes de que arranque React: nada brinca.
const APARTA = `try{var l=new URLSearchParams(location.search).get("linea");l=${JSON.stringify(Object.fromEntries(LINEAS_SOL.map((l) => [l.nombre, l.id])))}[l];if(l)document.documentElement.dataset.linea=l}catch(e){}`

export default async function PaginaCatalogo() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: APARTA }} />
      <Catalogo productos={await listarPrincipales()} />
    </>
  )
}
