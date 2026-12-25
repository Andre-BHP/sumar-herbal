/** Colores y retratos de la muestra D, para cualquier componente (servidor o cliente). */
import type { CSSProperties } from 'react'
import { LINEAS, PALETAS, PRODUCTOS } from './datos.js'
import OSC from './oscuro.json'
import TAM from './tamanos.json'
import { pub } from '@/tienda/ruta'

const PAL = PALETAS as Record<string, Record<string, string>>
const OPAL = OSC.paletas as Record<string, Record<string, string>>

export interface LineaPatio {
  id: string
  nombre: string
  corto?: string
  paleta: string
  lema: string
  inicial: string
}
export const LINEAS_PATIO = LINEAS as unknown as LineaPatio[]

/** Variables de color de una paleta, con su contrario para el tema oscuro (--o-*). */
export function vars(pal: string): CSSProperties {
  const v: Record<string, string> = {}
  for (const [k, x] of Object.entries(PAL[pal] ?? PAL.rojo)) v['--' + k] = x
  for (const [k, x] of Object.entries(OPAL[pal] ?? OPAL.rojo)) v['--o-' + k] = x
  return v as CSSProperties
}

const porNombre = new Map(LINEAS_PATIO.map((l) => [l.nombre, l]))
const porSlug = new Map(
  (PRODUCTOS as { slug: string; paleta: string }[]).map((p) => [p.slug, p.paleta]),
)

/** Paleta del producto: la suya si tiene envase en el patio; si no, la de su línea. */
export const paletaDe = (slug: string, linea: string) =>
  porSlug.get(slug) ?? porNombre.get(linea)?.paleta ?? 'rojo'
/** Contenido neto que se lee en la etiqueta, para cuando el panel no trae la presentación. */
export const netoDe = (slug: string) => {
  const p = (PRODUCTOS as { slug: string; neto?: string }[]).find((x) => x.slug === slug)
  return p?.neto ? `${p.neto}, según la etiqueta` : ''
}
export const lineaPatio = (linea: string) => porNombre.get(linea)

/** Retrato 3D del producto (fondo transparente) si existe. Si desde el panel se puso otra foto, manda la foto. */
export function retrato(slug: string, foto?: string | null): { src: string; w: number; h: number } | null {
  if (foto?.includes('/foto-panel-')) return null
  const t = (TAM as Record<string, number[]>)[slug]
  return t ? { src: pub(`/img/patio/${slug}.webp`), w: t[0], h: t[1] } : null
}
