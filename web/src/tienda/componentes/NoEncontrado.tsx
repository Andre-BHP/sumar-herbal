import Link from 'next/link'
import { Plancha } from '@/sol/Plancha'
import { frasco, variables } from '@/sol/vestir'

/** Cuerpo del 404: una hoja entera donde quedó la huella de un frasco que ya no está. Lo usan la tienda y las direcciones que no son de ninguna sección. */
export function NoEncontrado() {
  return (
    <section className="no-encontrado">
      <Plancha hoja="aromazen-lavanda-cbd" />
      <h1 className="n">Aquí no brotó nada</h1>
      <span className="huella-sola" aria-hidden="true" style={variables({ '--fr': `url("${frasco('aromazen-lavanda-cbd')!.src}")` })} />
      <div>
        <p>La dirección no existe o cambió de lugar.</p>
        <p className="salidas">
          <Link href="/catalogo" className="boton">
            Ver los productos
          </Link>
          <Link href="/">Volver al inicio</Link>
        </p>
      </div>
    </section>
  )
}
