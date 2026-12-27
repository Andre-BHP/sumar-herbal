import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'
import { version3d } from './version3d.mjs'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

// Demostración estática para GitHub Pages (scripts/demo-pages.mjs): sin servidor, sin headers, con base de ruta.
const DEMO = process.env.NEXT_PUBLIC_DEMO === '1'
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

const nextConfig: NextConfig = {
  ...(DEMO ? { output: 'export' as const, basePath: BASE, trailingSlash: true, images: { unoptimized: true } } : {}),
  poweredByHeader: false,
  env: { NEXT_PUBLIC_V3D: version3d(dirname) },
  // CSS dentro del HTML: sin hojas que bloqueen el primer pintado (medido: celular 73 sin esto, 80-84 con esto).
  experimental: { globalNotFound: true, inlineCss: true },
  async headers() {
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''} https://js.stripe.com https://*.paypal.com https://www.paypalobjects.com https://pay.google.com https://gc.zgo.at`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self'",
      "connect-src 'self' https://api.stripe.com https://*.paypal.com https://*.goatcounter.com https://*.ingest.sentry.io",
      "frame-src https://js.stripe.com https://hooks.stripe.com https://*.paypal.com https://pay.google.com",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
    return [
      {
        // Las reglas son de la página; en cada archivo de JavaScript eran 1.6 kB que nadie lee (14 kB por pantalla del panel).
        source: '/((?!admin|_next/static).*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://js.stripe.com" "https://www.paypal.com")' },
        ],
      },
      { source: '/_next/static/:archivo*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }] },
      { source: '/fuentes/:archivo*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
}

if (DEMO) delete nextConfig.headers

// Payload pide a todas las páginas el tema del sistema con «Critical-CH», y el navegador vuelve a pedir la página entera en la primera visita.
// Solo su propio panel lo usa: la tienda y /panel resuelven el tema en la página.
const conPayload = withPayload(nextConfig, { devBundleServerPackages: false })
const deTodo = conPayload.headers
if (deTodo) conPayload.headers = async () => (await deTodo()).map((r) => (r.headers.some((h) => h.key === 'Critical-CH') ? { ...r, source: '/admin/:path*' } : r))

export default conPayload
