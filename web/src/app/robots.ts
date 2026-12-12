import type { MetadataRoute } from 'next'
import { SITIO } from '@/tienda/datos'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/checkout', '/cuenta', '/pedido/', '/rastrear'] },
    sitemap: `${SITIO}/sitemap.xml`,
  }
}
