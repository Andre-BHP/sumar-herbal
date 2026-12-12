import Link from 'next/link'
import { Lamina } from '@/tienda/componentes/Lamina'

export const metadata = { title: 'Página no encontrada', robots: { index: false } }

export default function NoEncontrado() {
  return (
    <section className="contenedor no-encontrado">
      <Lamina tipo="flor" className="flor-404" />
      <p className="antetitulo">Error 404</p>
      <h1>
        Esta página aún no <em>brota</em>
      </h1>
      <p>La dirección no existe o cambió de lugar.</p>
      <Link href="/catalogo" className="boton boton-primario">
        Ir al catálogo
      </Link>
    </section>
  )
}
