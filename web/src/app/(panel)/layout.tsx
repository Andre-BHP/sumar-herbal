import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { pub } from '@/tienda/ruta'

export const metadata: Metadata = {
  title: { default: 'Panel de Sumar Herbal', template: '%s | Panel de Sumar Herbal' },
  robots: { index: false, follow: false },
  icons: { icon: pub('/img/patio/logo-96.webp'), apple: pub('/img/marca/icono-192.png') },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', colorScheme: 'light dark', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#a5101b' }, { media: '(prefers-color-scheme: dark)', color: '#07262c' }] }

/** Pantallas del panel y sus hojas para imprimir. Sin el encabezado de la tienda. */
export default function Raiz({ children }: { children: ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}
