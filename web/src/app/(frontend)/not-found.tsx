import Link from 'next/link'
import { vars } from '@/patio/vestir'
import { pub } from '@/tienda/ruta'

export const metadata = { title: 'Página no encontrada', robots: { index: false } }

export default function NoEncontrado() {
  return (
    <section className="contenedor no-encontrado">
      <span className="arco flor-404" style={vars('lila')}>
        <img src={pub('/img/patio/aromazen-lavanda-cbd.webp')} alt="" loading="lazy" />
      </span>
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
