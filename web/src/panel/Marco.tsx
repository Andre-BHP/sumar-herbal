/** Lo que comparten la entrada y las pantallas de adentro: estilos, letras y tema antes de pintar. */
import type { ReactNode } from 'react'
import './panel.css'
import { PRONTO } from '@/tienda/pronto'
import { pub } from '@/tienda/ruta'

const ANTES = `try{var t=localStorage.getItem("sumar-tema");if(t==="oscuro"||(t!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("oscuro")}catch(e){}`

export function Marco({ children }: { children: ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: ANTES }} />
      <script dangerouslySetInnerHTML={{ __html: PRONTO }} />
      <link rel="preload" href={pub('/fuentes/sofia-sans.woff2')} as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="preload" href={pub('/fuentes/shippori-800.woff2')} as="font" type="font/woff2" crossOrigin="anonymous" />
      {children}
    </>
  )
}
