import type { MetadataRoute } from 'next'
import { pub } from '@/tienda/ruta'

export const dynamic = 'force-static'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sumar Herbal',
    short_name: 'Sumar',
    description: 'Productos naturistas hechos en Zapopan, Jalisco.',
    lang: 'es-MX',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf7ff',
    theme_color: '#faf7ff',
    icons: [
      { src: pub('/img/marca/icono-192.png'), sizes: '192x192', type: 'image/png' },
      { src: pub('/img/marca/icono-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
