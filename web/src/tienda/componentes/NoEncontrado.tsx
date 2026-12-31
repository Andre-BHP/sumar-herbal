import Link from 'next/link'
import { Lamina } from '@/sol/Lamina'

/** Cuerpo del 404: lo usan la tienda (con barra y pie) y las direcciones que no son de ninguna sección. */
export function NoEncontrado() {
  return (
    <section className="contenedor no-encontrado">
      <div>
        <p className="antetitulo">Error 404</p>
        <h1>
          Aquí no <em>brotó</em> nada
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
      <Lamina p={{ slug: 'aromazen-lavanda-cbd', nombre: '', linea: 'Aromaterapia', foto: null }} mancha="tarjeta-3" lugar={3} sizes="12rem" />
    </section>
  )
}
