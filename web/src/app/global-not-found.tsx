import type { Metadata } from 'next'
import Link from 'next/link'
import { Lamina } from '@/tienda/componentes/Lamina'
import './(frontend)/globales.css'

export const metadata: Metadata = { title: 'Página no encontrada | Sumar Herbal', robots: { index: false } }

/** 404 para direcciones que no existen en ninguna sección (la app tiene dos layouts raíz: tienda y panel). */
export default function NoEncontradoGlobal() {
  return (
    <html lang="es-MX">
      <body>
        <main id="contenido" className="contenedor no-encontrado">
          <Lamina tipo="flor" className="flor-404" />
          <p className="antetitulo">Error 404</p>
          <h1>
            Esta página aún no <em>brota</em>
          </h1>
          <p>La dirección no existe o cambió de lugar.</p>
          <Link href="/catalogo" className="boton boton-primario">
            Ir al catálogo
          </Link>
        </main>
      </body>
    </html>
  )
}
