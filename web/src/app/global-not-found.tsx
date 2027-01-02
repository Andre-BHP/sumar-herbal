import type { Metadata } from 'next'
import Link from 'next/link'
import '@/sol/sol.css'
import '@/sol/escena.css'
import '@/sol/producto.css'
import '@/sol/hoja.css'
import '@/sol/pedido.css'
import '@/sol/estados.css'
import { NoEncontrado } from '@/tienda/componentes/NoEncontrado'
import { pub } from '@/tienda/ruta'

export const metadata: Metadata = {
  title: 'Página no encontrada | Sumar Herbal',
  robots: { index: false },
}

// Mismo tema que la tienda, antes de pintar.
const TEMA = `try{var t=localStorage.getItem("sumar-tema");if(t==="oscuro"||(t!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("oscuro")}catch(e){}`

/** 404 para direcciones que no existen en ninguna sección (la app tiene dos layouts raíz: tienda y panel). */
export default function NoEncontradoGlobal() {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
      </head>
      <body>
        <header className="barra">
          <Link className="marca" href="/" prefetch={false} aria-label="Sumar Herbal, ir al inicio">
            <img src={pub('/img/patio/logo-96.webp')} alt="" width={40} height={40} />
            <span>Sumar Herbal</span>
          </Link>
        </header>
        <main id="contenido">
          <NoEncontrado />
        </main>
      </body>
    </html>
  )
}
