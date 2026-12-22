import type { Metadata } from 'next'
import Link from 'next/link'
import { vars } from '@/patio/vestir'
import '@/patio/patio.css'
import './(frontend)/globales.css'
import { pub } from '@/tienda/ruta'

export const metadata: Metadata = {
  title: 'Página no encontrada | Sumar Herbal',
  robots: { index: false },
}

/** 404 para direcciones que no existen en ninguna sección (la app tiene dos layouts raíz: tienda y panel). */
export default function NoEncontradoGlobal() {
  return (
    <html lang="es-MX">
      <body>
        <main id="contenido" className="contenedor no-encontrado">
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
        </main>
      </body>
    </html>
  )
}
