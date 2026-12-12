/** Lecturas del catálogo para las páginas (servidor). */
import config from '@payload-config'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'
import { pesosACentavos } from '../comercio/reglas'
import type { Linea } from '../comercio/tipos'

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
  /** Id del producto principal si este es otra presentación del mismo. */
  varianteDe: number | null
  foto: { url: string; chica: string; media: string; grande: string; alt: string } | null
}

type Doc = Record<string, any>

function vista(p: Doc): ProductoVista {
  const f = p.foto && typeof p.foto === 'object' ? p.foto : null
  const url = (t?: string) => (f ? (t && f.sizes?.[t]?.url) || f.url : '')
  return {
    id: p.id,
    slug: p.slug,
    nombre: p.nombre,
    linea: p.linea,
    precioCentavos: pesosACentavos(p.precio),
    stock: p.stock,
    disponible: !!p.activo && !!p.ventaEnLinea && p.stock > 0,
    descripcion: p.descripcion ?? '',
    presentacion: p.presentacion ?? '',
    ingredientes: p.ingredientes ?? '',
    modoUso: p.modoUso ?? '',
    objetivo: p.objetivo ?? '',
    ventaEnLinea: !!p.ventaEnLinea,
    destacado: !!p.destacado,
    varianteDe: p.varianteDe == null ? null : typeof p.varianteDe === 'object' ? p.varianteDe.id : Number(p.varianteDe),
    foto: f ? { url: url(), chica: url('chica'), media: url('media'), grande: url('grande'), alt: f.alt ?? p.nombre } : null,
  }
}

async function payload() {
  return getPayload({ config })
}

export async function listarProductos(): Promise<ProductoVista[]> {
  const r = await (await payload()).find({ collection: 'productos', where: { activo: { equals: true } }, sort: 'posicion', limit: 200, depth: 1, overrideAccess: false })
  return r.docs.map(vista)
}

/** Catálogo sin las presentaciones extra: cada producto aparece una vez. */
export async function listarPrincipales(): Promise<ProductoVista[]> {
  return (await listarProductos()).filter((p) => p.varianteDe == null)
}

/** El producto principal y sus otras presentaciones, para el selector de la ficha. */
export async function presentaciones(p: ProductoVista): Promise<ProductoVista[]> {
  const base = p.varianteDe ?? p.id
  const r = await (await payload()).find({
    collection: 'productos',
    where: { and: [{ activo: { equals: true } }, { or: [{ id: { equals: base } }, { varianteDe: { equals: base } }] }] },
    sort: 'precio',
    limit: 20,
    depth: 0,
    overrideAccess: false,
  })
  return r.docs.length > 1 ? r.docs.map(vista) : []
}

export async function productoPorSlug(slug: string): Promise<ProductoVista | null> {
  const r = await (await payload()).find({ collection: 'productos', where: { slug: { equals: slug }, activo: { equals: true } }, limit: 1, depth: 1, overrideAccess: false })
  return r.docs[0] ? vista(r.docs[0]) : null
}

export async function configEnvio(): Promise<{ costoCentavos: number; gratisDesdeCentavos: number | null }> {
  const g = (await (await payload()).findGlobal({ slug: 'envio', depth: 0 })) as Doc
  return { costoCentavos: pesosACentavos(g?.costo ?? 120), gratisDesdeCentavos: g?.gratisDesde == null ? null : pesosACentavos(g.gratisDesde) }
}

/** Más vendidos según pedidos pagados; si aún no hay ventas, destacados y uno por línea. */
export async function masVendidos(limite = 4): Promise<ProductoVista[]> {
  const p = await payload()
  const todos = await listarProductos()
  const r = await (p.db as any).drizzle.execute(sql`
    SELECT i.producto_id AS id, SUM(i.cantidad) AS n FROM pedidos_items i
    JOIN pedidos o ON o.id = i._parent_id
    WHERE o.estado IN ('pagado','preparando','enviado','entregado')
    GROUP BY i.producto_id ORDER BY n DESC LIMIT ${limite * 2}`)
  const porId = new Map(todos.map((t) => [t.id, t]))
  const lista = ((r.rows ?? r) as { id: number }[]).map((x) => porId.get(Number(x.id))).filter((x): x is ProductoVista => !!x?.disponible).slice(0, limite)
  const usados = new Set(lista.map((x) => x.id))
  const resto = todos.filter((t) => t.disponible && !usados.has(t.id)).sort((a, b) => Number(b.destacado) - Number(a.destacado))
  const porLinea = new Map<string, ProductoVista[]>()
  for (const t of resto) porLinea.set(t.linea, [...(porLinea.get(t.linea) ?? []), t])
  while (lista.length < limite && [...porLinea.values()].some((g) => g.length)) {
    for (const g of porLinea.values()) if (g.length && lista.length < limite) lista.push(g.shift()!)
  }
  return lista
}

/** pg_trgm: similitud por palabra sobre nombre, línea, objetivo y descripción. */
export async function buscarProductos(consulta: string): Promise<number[]> {
  const p = await payload()
  const q = consulta.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  const r = await (p.db as any).drizzle.execute(sql`
    SELECT id FROM productos
    WHERE activo = true AND (
      word_similarity(${q}, sin_acentos(nombre || ' ' || coalesce(objetivo,'') || ' ' || coalesce(descripcion,''))) > 0.4
      OR sin_acentos(nombre || ' ' || linea::text || ' ' || coalesce(descripcion,'')) LIKE ${'%' + q + '%'}
    )
    ORDER BY word_similarity(${q}, sin_acentos(nombre)) DESC LIMIT 50`)
  return ((r.rows ?? r) as { id: number }[]).map((x) => Number(x.id))
}
