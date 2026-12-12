import type { ReactNode } from 'react'

export const metadata = { title: 'Sumar Herbal | Panel', robots: { index: false, follow: false } }

/** Páginas imprimibles del panel (comprobante y etiqueta). Sin el encabezado de la tienda. */
export default function Panel({ children }: { children: ReactNode }) {
  return (
    <html lang="es-MX">
      <body>{children}</body>
    </html>
  )
}
