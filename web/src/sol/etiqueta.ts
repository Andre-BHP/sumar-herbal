/** Lo que dice la etiqueta de cada frasco, en texto: se transcribe, no se agrega nada. */
import { PRODUCTOS } from '@/patio/datos.js'

interface Dato { slug: string; neto?: string; etiqueta: { modelo: string; titulo?: string; sobre?: string } }
const D = new Map((PRODUCTOS as unknown as Dato[]).map((p) => [p.slug, p]))
const frase = (t = '') => t[0] + t.slice(1).toLowerCase()

export function dichoEnEtiqueta(slug: string): string {
  const p = D.get(slug)
  if (!p) return ''
  const e = p.etiqueta, n = p.neto ? ` Contenido neto: ${p.neto}.` : ''
  const t: Record<string, string> = {
    micro: `Sumar. Suplemento alimenticio herbal. ${frase(e.titulo)}, microdosis.`,
    propoleo: 'Sumar. Propóleo natural.',
    tintura: `Sumar. Suplemento alimenticio. ${frase(e.sobre)}, ${e.titulo?.toLowerCase()} 13+1.`,
    cbd: `Cannabidiol, full spectrum, ${e.titulo?.toLowerCase()}.`,
    aroma: `Sumar. Aromaterapia herbal. Aromazen ${e.titulo?.toLowerCase()}.`,
    coco: slug.includes('stick') ? 'Sumar. Desodorante de coco. Producto 100% natural, orgánico, vegano.' : 'Desodorante de coco. 100% natural, vegano.',
    crema: 'Crema corporal humectante. Para todo tipo de piel.',
    unguento: 'Ungüento CBD. Producto natural.',
    lubrisex: 'Lubrisex natural. Lubricante íntimo unisex.',
  }
  return t[e.modelo] ? t[e.modelo] + n : ''
}
/** Contenido neto de la etiqueta, solo la medida («30 ml»). */
export const medida = (slug: string) => D.get(slug)?.neto ?? ''
/** ¿Se puede armar en 3D? */
export const hayGiro = (slug: string) => D.has(slug)
