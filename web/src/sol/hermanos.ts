import type { ProductoVista } from '@/servicios/catalogo'
import { LINEAS_SOL } from './vestir'

// Sugerir otra fórmula de microdosis o tintura sonaría a consejo de salud: ahí se enseña un producto de cada otra línea.
const SIN_CONSEJO = new Set(['Microdosis', 'Tinturas'])

/** Los que acompañan a un producto: sus hermanos de línea y, si faltan para llenar la fila, uno de cada otra línea. */
export function hermanosDe(p: ProductoVista, todos: ProductoVista[], cuantos = 3): { titulo: string; lista: ProductoVista[] } {
  const libres = todos.filter((o) => o.disponible && o.id !== p.id && o.id !== p.varianteDe)
  const suyos = SIN_CONSEJO.has(p.linea) ? [] : libres.filter((o) => o.linea === p.linea)
  // De cada otra línea, el producto con el que abre.
  const otros = LINEAS_SOL.filter((l) => l.nombre !== p.linea).flatMap((l) => libres.find((o) => o.slug === l.inicial) ?? libres.find((o) => o.linea === l.nombre) ?? [])
  const lista = [...suyos, ...otros].slice(0, cuantos)
  return { titulo: suyos.length && lista.every((o) => o.linea === p.linea) ? `Más de ${p.linea}` : suyos.length ? 'También en la tienda' : 'De las otras líneas', lista }
}
