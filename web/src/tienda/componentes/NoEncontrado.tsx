import Link from 'next/link'
import { vars } from '@/patio/vestir'
import { pub } from '@/tienda/ruta'

/** Cuerpo del 404: lo usan la tienda (con barra y pie) y las direcciones que no son de ninguna sección. */
export function NoEncontrado() {
  return (
    <section className="contenedor no-encontrado">
      <div>
        <p className="antetitulo">Error 404</p>
        <h1>
          Esta página aún no <em>brota</em>
        </h1>
        <p>La dirección no existe o cambió de lugar.</p>
        <p className="salidas">
          <Link href="/catalogo" className="boton boton-primario">
            Ver los productos
          </Link>
          <Link href="/" className="boton boton-secundario">
            Volver al inicio
          </Link>
        </p>
      </div>
      <span className="arco flor-404" style={vars('lila')}>
        <img src={pub('/img/patio/aromazen-lavanda-cbd.webp')} alt="" loading="lazy" />
      </span>
    </section>
  )
}
