import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { ICONOS } from '@/patio/cuerpo'
import { CarritoProvider } from '@/tienda/carrito'
import { CajonCarrito } from '@/tienda/componentes/CajonCarrito'
import { Encabezado } from '@/tienda/componentes/Encabezado'
import { Pie } from '@/tienda/componentes/Pie'
import { TemaProvider } from '@/tienda/componentes/Tema'
import { SITIO, whatsapp } from '@/tienda/datos'
import '@/patio/patio.css'
import './globales.css'
import { BASE, DEMO, pub } from '@/tienda/ruta'

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: { default: 'Sumar Herbal | Herbolaria de Zapopan', template: '%s | Sumar Herbal' },
  description: 'Herbolaria de Zapopan en cinco patios: microdosis, tinturas, cuidado personal, CBD y aromaterapia. Envíos a todo México.',
  openGraph: { locale: 'es_MX', siteName: 'Sumar Herbal', type: 'website', images: [pub('/img/marca/icono-512.png')] },
  icons: { icon: pub('/img/patio/logo-96.webp'), apple: pub('/img/marca/icono-192.png') },
}

export const viewport: Viewport = { themeColor: '#fff5ea', width: 'device-width', initialScale: 1, viewportFit: 'cover', colorScheme: 'light dark' }

// Antes de pintar: tema guardado o el del equipo, sin parpadeo.
// En el inicio, además, precarga con prioridad alta la imagen fija del patio del tema que se va a ver (es lo más
// grande de la primera pantalla mientras el 3D no se arma).
const ANTES = `try{var t=localStorage.getItem("sumar-tema");if(t==="oscuro"||(t!=="claro"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("oscuro")}catch(e){}` +
  `try{if(location.pathname.replace(/\\/$/,"")===${JSON.stringify(BASE)}){var q=${JSON.stringify(pub('/img/patio/'))}+"quieta-"+(document.documentElement.classList.contains("oscuro")?"noche-":"")+"0",l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";l.imageSrcset=q+"-800.webp 800w, "+q+".webp 1600w";l.imageSizes="100vw";l.href=q+".webp";document.head.appendChild(l)}}catch(e){}`

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANTES }} />
        {/* Las dos letras del titular (lo más grande de la primera vista); Archivo entra con swap. */}
        <link rel="preload" href={pub('/fuentes/sansita-swashed-var.woff2')} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={pub('/fuentes/young-serif-400.woff2')} as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <div dangerouslySetInnerHTML={{ __html: ICONOS }} />
        <TemaProvider>
          <CarritoProvider>
            <a className="salto" href="#contenido">
              Saltar al contenido
            </a>
            <Encabezado />
            <main id="contenido" tabIndex={-1}>
              {children}
            </main>
            <Pie />
            <CajonCarrito />
            {DEMO && (
              <p className="aviso-demo">
                Demostración: precios reales, pero no se cobra nada. <a href={whatsapp('Hola, vi la tienda en línea y quiero hacer un pedido.')}>Pide por WhatsApp</a>
              </p>
            )}
          </CarritoProvider>
        </TemaProvider>
      </body>
    </html>
  )
}
