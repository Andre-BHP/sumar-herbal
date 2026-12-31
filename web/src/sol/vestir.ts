/** «Impresión de sol»: pigmento de cada línea, frasco, planta y huella, para cualquier componente (servidor o cliente). */
import type { CSSProperties } from 'react'
import { PRODUCTOS } from '@/patio/datos.js'
import { LINEAS_PATIO } from '@/patio/vestir'
import { pub } from '@/tienda/ruta'
import FRASCOS from './frascos.json'

export { LINEAS_PATIO as LINEAS_SOL, lineaPatio as lineaSol, netoDe } from '@/patio/vestir'

const porNombre = new Map(LINEAS_PATIO.map((l) => [l.nombre, l.id]))
/** Clase con el pigmento de la línea (sol.css). Sin línea conocida, el morado de la tienda. */
export const tinte = (linea?: string | null) => `l-${porNombre.get(linea ?? '') ?? 'aromaterapia'}`

const LINEA_DE = new Map((PRODUCTOS as { slug: string; linea: string }[]).map((p) => [p.slug, LINEAS_PATIO.find((l) => l.id === p.linea)]))
/** Línea de un producto por su dirección: la bolsa guardada solo trae la dirección. */
export const lineaDeSlug = (slug: string) => LINEA_DE.get(slug)

export const sol = (archivo: string) => `url("${pub(`/img/sol/${archivo}.webp`)}")`
export const variables = (v: Record<string, string | number>) => v as CSSProperties

const PLANTAS: Record<string, string> = { microdosis: 'micro', tinturas: 'tint', cuidado: 'cuidado', cbd: 'cbd', aromaterapia: 'aroma' }
// Plantas con nombre en la etiqueta: el romero tiene la suya; menta y canela no están dibujadas, así que solo dejan la huella del frasco.
const PROPIAS: Record<string, string | null> = { 'aromazen-romero-cbd': 'romero', 'aromazen-menta-cbd': null, 'aromazen-canela-cbd': null }
/** Planta impresa del producto: la de su línea. Es escenografía, no su lista de ingredientes (lo dice el pie). */
export const planta = (linea: string, slug?: string) => {
  const p = slug && slug in PROPIAS ? PROPIAS[slug] : PLANTAS[porNombre.get(linea) ?? '']
  return p ? sol(`planta-${p}`) : null
}

export interface Frasco { src: string; srcSet: string; w: number; h: number }
/** Frasco acostado en el papel, con su sombra, en dos tamaños. Si desde el panel se puso otra foto, manda la foto (null). */
export function frasco(slug: string, foto?: string | null): Frasco | null {
  if (foto?.includes('/foto-panel-')) return null
  const t = (FRASCOS as Record<string, number[]>)[slug]
  if (!t) return null
  const u = pub(`/img/sol/f/${slug}`)
  return { src: `${u}.webp`, srcSet: `${u}.webp ${t[0]}w, ${u}-g.webp ${t[2]}w`, w: t[0], h: t[1] }
}

/** Al agregar, la planta y la huella se vuelven a revelar como en el papel al sol. Corto y una sola vez; directo con movimiento reducido. */
export function revelar(donde: Element | null | undefined) {
  if (!donde || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  donde.classList.remove('sol')
  void (donde as HTMLElement).offsetWidth
  donde.classList.add('sol')
  setTimeout(() => donde.classList.remove('sol'), 700)
}
