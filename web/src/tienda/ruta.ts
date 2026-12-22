/**
 * Rutas públicas y modo de demostración.
 * En la tienda real BASE es '' y DEMO es false. La demostración estática de GitHub Pages
 * (scripts/demo-pages.mjs) se compila con NEXT_PUBLIC_BASE_PATH=/sumar-herbal y NEXT_PUBLIC_DEMO=1.
 */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
export const DEMO = process.env.NEXT_PUBLIC_DEMO === '1'

/** Formas de pago que de verdad se ofrecen: la demostración no tiene pasarelas y cierra por WhatsApp. */
export const PAGOS = DEMO ? 'Pagos por WhatsApp.' : 'Pagos con PayPal, tarjeta, Google Pay y Apple Pay.'

/** Archivo de public/ con la base de la ruta (las <img> y los <link> no la llevan solos). */
export const pub = (ruta: string) => BASE + ruta

/** Página de un pedido: en la demostración no hay rutas dinámicas, va por parámetro. */
export const rutaPedido = (folio: string) => (DEMO ? `/pedido/?folio=${encodeURIComponent(folio)}` : `/pedido/${encodeURIComponent(folio)}`)
