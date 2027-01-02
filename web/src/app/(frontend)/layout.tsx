import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { ICONOS } from '@/patio/cuerpo'
import { CarritoProvider } from '@/tienda/carrito'
import { AvisoRed } from '@/tienda/componentes/AvisoRed'
import { CajonCarrito } from '@/tienda/componentes/CajonCarrito'
import { Encabezado } from '@/tienda/componentes/Encabezado'
import { Pie } from '@/tienda/componentes/Pie'
import { TemaProvider } from '@/tienda/componentes/Tema'
import { SITIO } from '@/tienda/datos'
import '@/sol/sol.css'
import '@/sol/escena.css'
import '@/sol/catalogo.css'
import '@/sol/producto.css'
import '@/sol/hoja.css'
import '@/sol/pedido.css'
import '@/sol/estados.css'
import { PRONTO } from '@/tienda/pronto'
import { pub } from '@/tienda/ruta'

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: { default: 'Sumar Herbal | Herbolaria de Zapopan', template: '%s | Sumar Herbal' },
  description: 'Herbolaria de Zapopan en cinco líneas: microdosis, tinturas, cuidado personal, CBD y aromaterapia. Envíos a todo México.',
  openGraph: { locale: 'es_MX', siteName: 'Sumar Herbal', type: 'website', images: [pub('/img/marca/icono-512.png')] },
  icons: { icon: pub('/img/patio/logo-96.webp'), apple: pub('/img/marca/icono-192.png') },
}

export const viewport: Viewport = { themeColor: '#eef0ed', width: 'device-width', initialScale: 1, viewportFit: 'cover', colorScheme: 'light dark' }

// Antes de pintar: tema guardado o el del equipo, sin parpadeo.
// También: data-baja mientras la página no está hasta arriba (la barra deja de ser transparente) y data-anda desde el primer gesto.
const ANTES = `(function(){var h=document.documentElement,f=function(){h.toggleAttribute("data-baja",scrollY>8);scrollY>0&&g()},g=function(){h.setAttribute("data-anda","")};addEventListener("scroll",f,{passive:true});["touchstart","wheel","keydown"].forEach(function(e){addEventListener(e,g,{passive:true,once:true})});f()})();try{var t=localStorage.getItem("sumar-tema");if(t==="oscuro"||(t!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("oscuro")}catch(e){}`

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="es-MX" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANTES }} />
        <script dangerouslySetInnerHTML={{ __html: PRONTO }} />
        {/* Títulos y texto: las dos únicas letras de la tienda. */}
        <link rel="preload" href={pub('/fuentes/shippori-800.woff2')} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={pub('/fuentes/sofia-sans.woff2')} as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <div dangerouslySetInnerHTML={{ __html: ICONOS }} />
        <TemaProvider>
          <CarritoProvider>
            <a className="salto" href="#contenido">
              Saltar al contenido
            </a>
            <AvisoRed />
            <Encabezado />
            <main id="contenido" tabIndex={-1}>
              {children}
            </main>
            <Pie />
            <CajonCarrito />
          </CarritoProvider>
        </TemaProvider>
      </body>
    </html>
  )
}
