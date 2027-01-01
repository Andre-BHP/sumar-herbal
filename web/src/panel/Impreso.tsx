/** La impresión del pedido, la misma que ve el cliente: una franja por producto con su planta y su frasco. */
import { HojaPedido, slugDe } from '@/sol/HojaPedido'
import '@/sol/hoja.css'
import type { Articulo } from './tipos'

export const Impreso = ({ de, max = 4, clase, rev }: { de: Articulo[]; max?: number; clase?: string; rev?: number }) => (
  <HojaPedido clase={clase} rev={rev} lineas={de.slice(0, max).map((a) => ({ slug: slugDe(a.nombre), cantidad: a.cantidad, foto: a.foto }))} />
)
