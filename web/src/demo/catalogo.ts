/**
 * Catálogo de la demostración estática (GitHub Pages): reemplaza a src/servicios/catalogo.ts al compilar
 * con scripts/demo-pages.mjs. Los datos salen de src/demo/catalogo.json (npm run demo:datos, desde la base).
 */
import { coincide } from '@/tienda/busqueda'
import { pub } from '@/tienda/ruta'
import type { Linea } from '@/comercio/tipos'
import datos from '@/demo/catalogo.json'

export interface ProductoVista {
  id: number
  slug: string
  nombre: string
  linea: Linea
  precioCentavos: number
  stock: number
  disponible: boolean
  descripcion: string
  presentacion: string
  ingredientes: string
  modoUso: string
  objetivo: string
  ventaEnLinea: boolean
  destacado: boolean
  varianteDe: number | null
  foto: { url: string; chica: string; media: string; grande: string; alt: string } | null
}

const TODOS: ProductoVista[] = (datos.productos as unknown as ProductoVista[]).map((p) => {
  const f = pub(`/img/patio/${p.slug}.webp`)
  return { ...p, foto: { url: f, chica: f, media: f, grande: f, alt: p.nombre } }
})

export async function listarProductos(): Promise<ProductoVista[]> {
  return TODOS
}
export async function listarPrincipales(): Promise<ProductoVista[]> {
  return TODOS.filter((p) => p.varianteDe == null)
}
export async function presentaciones(p: ProductoVista): Promise<ProductoVista[]> {
  const base = p.varianteDe ?? p.id
  const r = TODOS.filter((x) => x.id === base || x.varianteDe === base).sort((a, b) => a.precioCentavos - b.precioCentavos)
  return r.length > 1 ? r : []
}
export async function productoPorSlug(slug: string): Promise<ProductoVista | null> {
  return TODOS.find((p) => p.slug === slug) ?? null
}
export async function configEnvio() {
  return datos.envio as { costoCentavos: number; gratisDesdeCentavos: number | null }
}
export async function masVendidos(limite = 4): Promise<ProductoVista[]> {
  return TODOS.filter((p) => p.disponible).sort((a, b) => Number(b.destacado) - Number(a.destacado)).slice(0, limite)
}
export async function buscarProductos(consulta: string): Promise<number[]> {
  return TODOS.filter((p) => coincide(consulta, `${p.nombre} ${p.linea} ${p.objetivo} ${p.descripcion}`)).map((p) => p.id)
}
/** Para la API simulada del navegador. */
export const CATALOGO_DEMO = TODOS
