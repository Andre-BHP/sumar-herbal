import type { MetadataRoute } from 'next'
import { listarProductos } from '@/servicios/catalogo'
import { SITIO } from '@/tienda/datos'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fijos = ['', '/catalogo', '/nosotros', '/legal/privacidad', '/legal/terminos', '/legal/envios']
  const productos = await listarProductos().catch(() => [])
  return [
    ...fijos.map((r) => ({ url: `${SITIO}${r || '/'}`, changeFrequency: 'weekly' as const, priority: r === '' ? 1 : 0.6 })),
    ...productos.map((p) => ({ url: `${SITIO}/producto/${p.slug}`, changeFrequency: 'weekly' as const, priority: 0.8 })),
  ]
}
