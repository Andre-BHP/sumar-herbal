import type { Metadata } from 'next'
import { pub } from '@/tienda/ruta'

export const metadata: Metadata = { title: 'Panel de la tienda', robots: { index: false } }

/** El panel necesita servidor y cuentas; en la demostración se muestra con capturas de la tienda real. */
const VISTAS: [string, string][] = [
  ['05-panel-tablero-almacen', 'Tablero: ventas del día, pedidos por surtir y existencias bajas.'],
  ['06-panel-pedido-enviado', 'Pedido: estado, historial, paquetería y guía.'],
  ['07-comprobante', 'Comprobante imprimible para el cliente.'],
  ['08-etiqueta-envio', 'Etiqueta de envío lista para pegar en la caja.'],
  ['09-panel-bitacora', 'Bitácora: quién cambió qué y cuándo.'],
  ['10-panel-tablero-oscuro', 'El mismo tablero en tema oscuro.'],
]

export default function PaginaPanel() {
  return (
    <section className="contenedor panel-demo">
      <h1>Panel de la tienda</h1>
      <p>
        Aquí se surten los pedidos, se cambian precios y existencias, se crean cupones y se descarga el Excel de ventas. Necesita servidor y cuenta, así que en esta demostración lo ves en
        capturas.
      </p>
      {VISTAS.map(([archivo, texto]) => (
        <figure key={archivo}>
          <img src={pub(`/demo/panel/${archivo}.webp`)} alt={texto} loading="lazy" decoding="async" />
          <figcaption>{texto}</figcaption>
        </figure>
      ))}
    </section>
  )
}
