import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { CarritoProvider } from '@/tienda/carrito'
import { CajonCarrito } from '@/tienda/componentes/CajonCarrito'
import { Encabezado } from '@/tienda/componentes/Encabezado'
import { Pie } from '@/tienda/componentes/Pie'
import { SITIO } from '@/tienda/datos'
import './globales.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: { default: 'Sumar Herbal | Productos naturistas en Zapopan', template: '%s | Sumar Herbal' },
  description: 'Microdosis, tinturas, CBD, aromaterapia y cuidado personal hechos en Zapopan, Jalisco. Envíos a todo México.',
  openGraph: { locale: 'es_MX', siteName: 'Sumar Herbal', type: 'website', images: ['/img/marca/icono-512.png'] },
  icons: { apple: '/img/marca/icono-192.png' },
}

export const viewport: Viewport = { themeColor: '#faf7ff', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="es-MX">
      <head>
        <link rel="preload" href="/fuentes/inter-tight.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fuentes/fraunces.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <CarritoProvider>
          <a className="saltar" href="#contenido">Saltar al contenido</a>
          <div className="marco">
            <Encabezado />
            <main id="contenido" tabIndex={-1}>{children}</main>
            <Pie />
          </div>
          <CajonCarrito />
        </CarritoProvider>
      </body>
    </html>
  )
}
