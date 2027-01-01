/** Productos, clientes y búsqueda general. Igual que `datos.ts`: SQL corto y solo lo que se pinta. */
import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { LINEAS } from '../comercio/tipos'
import { VENDIDOS } from '../servicios/tablero'
import { ARTICULOS, articulo, con, correr, foto, iso, lista, n, POR_PAGINA } from './datos'
import type { ClienteFila, DetalleCliente, FichaProducto, FilaProducto, FiltroProductos, PaginaClientes, PaginaProductos, ResultadosBusqueda } from './tipos'

const VACIO = (c: string) => sql.raw(`coalesce(btrim(p.${c}), '') = ''`)
const INCOMPLETO = sql`(${VACIO('ingredientes')} OR ${VACIO('presentacion')} OR p.foto_id IS NULL)`
const POCO = sql`(p.activo AND p.stock <= coalesce(p.stock_minimo, 5))`
const ORDEN = sql`array_position(ARRAY[${sql.raw(LINEAS.map((l) => `'${l}'`).join(','))}]::text[], p.linea::text), p.posicion NULLS LAST, p.id`
const COLUMNAS = sql`p.id, p.nombre, p.slug, p.linea, p.presentacion, p.precio, p.stock, p.stock_minimo, p.activo, p.venta_en_linea, m.sizes_chica_filename AS foto, p.foto_id,
  ${VACIO('ingredientes')} AS sin_ing, ${VACIO('presentacion')} AS sin_pre`

const producto = (f: Record<string, any>): FilaProducto => ({
  id: n(f.id), nombre: f.nombre, slug: f.slug ?? '', linea: f.linea, presentacion: f.presentacion ?? '', precio: n(f.precio), stock: n(f.stock), minimo: n(f.stock_minimo ?? 5), activo: !!f.activo, enLinea: !!f.venta_en_linea,
  foto: foto(f.foto), fotoId: f.foto_id ? n(f.foto_id) : null, falta: [!f.foto && 'la foto', f.sin_pre && 'la presentación', f.sin_ing && 'los ingredientes'].filter(Boolean) as string[],
})
const parecido = (columnas: string, q: string) => sql`sin_acentos(translate(${sql.raw(columnas)}, 'ÁÉÍÓÚÜÑ', 'aeiouun')) LIKE ${con(q)}`

export async function paginaProductos(payload: Payload, op: { filtro: FiltroProductos; q?: string; pagina?: number }): Promise<PaginaProductos> {
  const q = (op.q ?? '').trim().slice(0, 80)
  const f = op.filtro
  const donde = sql`WHERE ${f === 'todos' ? sql`true` : f === 'incompletos' ? INCOMPLETO : f === 'poco' ? POCO : sql`p.linea = ${f}`} ${q ? sql`AND ${parecido("p.nombre || ' ' || coalesce(p.presentacion, '')", q)}` : sql``}`
  const [c, t] = await Promise.all([
    correr(payload, sql`SELECT p.linea, COUNT(*) AS n, COUNT(*) FILTER (WHERE ${INCOMPLETO}) AS inc, COUNT(*) FILTER (WHERE ${POCO}) AS poco FROM productos p GROUP BY p.linea`),
    correr(payload, sql`SELECT COUNT(*) AS n FROM productos p ${donde}`),
  ])
  const suma = (k: string) => c.reduce((s, x) => s + n(x[k]), 0)
  const cuentas = { todos: suma('n'), incompletos: suma('inc'), poco: suma('poco'), ...Object.fromEntries(LINEAS.map((l) => [l, n(c.find((x) => x.linea === l)?.n)])) } as Record<FiltroProductos, number>
  const total = n(t[0]?.n)
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const pagina = Math.min(Math.max(1, Math.trunc(op.pagina ?? 1) || 1), paginas)
  const r = await correr(payload, sql`SELECT ${COLUMNAS} FROM productos p LEFT JOIN medios m ON m.id = p.foto_id ${donde} ORDER BY ${ORDEN} LIMIT ${POR_PAGINA} OFFSET ${(pagina - 1) * POR_PAGINA}`)
  return { filtro: f, q, pagina, paginas, total, cuentas, filas: r.map(producto) }
}

export async function fichaProducto(payload: Payload, id: number): Promise<FichaProducto | null> {
  const [f] = await correr(payload, sql`SELECT ${COLUMNAS}, p.descripcion, p.objetivo, p.modo_uso, p.ingredientes, p.destacado, p.variante_de_id, p.updated_at FROM productos p LEFT JOIN medios m ON m.id = p.foto_id WHERE p.id = ${id}`)
  if (!f) return null
  return { ...producto(f), descripcion: f.descripcion ?? '', objetivo: f.objetivo ?? '', modoUso: f.modo_uso ?? '', ingredientes: f.ingredientes ?? '', destacado: !!f.destacado, varianteDe: f.variante_de_id ? n(f.variante_de_id) : null, version: iso(f.updated_at) }
}

/** Productos que pueden tener otra presentación: los que no son presentación de otro. */
export const principales = async (payload: Payload): Promise<{ id: number; nombre: string }[]> =>
  (await correr(payload, sql`SELECT id, nombre FROM productos WHERE variante_de_id IS NULL ORDER BY nombre`)).map((f) => ({ id: n(f.id), nombre: f.nombre }))

/** La vitrina de una línea, en el orden en que se ve en la tienda. */
export async function vitrina(payload: Payload, linea: string): Promise<FilaProducto[]> {
  return (await correr(payload, sql`SELECT ${COLUMNAS} FROM productos p LEFT JOIN medios m ON m.id = p.foto_id WHERE p.linea = ${linea} ORDER BY ${ORDEN}`)).map(producto)
}

/** Quien compró sin cuenta también es cliente: se juntan por correo. La clave es el id de su cuenta o de su primer pedido, nunca el correo. */
const COMPRAS = sql`(SELECT lower(cliente_email) AS correo, MIN(id) AS primero, COUNT(*) FILTER (WHERE estado IN (${lista(VENDIDOS)})) AS pedidos,
  coalesce(SUM(total_centavos) FILTER (WHERE estado IN (${lista(VENDIDOS)})), 0) AS total, MAX(created_at) AS ultimo,
  (array_agg(cliente_nombre ORDER BY id DESC))[1] AS nombre, (array_agg(cliente_telefono ORDER BY id DESC))[1] AS telefono, (array_agg(envio_ciudad || ', ' || envio_estado ORDER BY id DESC))[1] AS lugar
  FROM pedidos GROUP BY lower(cliente_email))`
const PERSONAS = sql`(SELECT coalesce(u.id, 0) AS cuenta, c.primero, coalesce(u.nombre, c.nombre) AS nombre, coalesce(lower(u.email), c.correo) AS correo, coalesce(nullif(u.telefono, ''), c.telefono) AS telefono, c.lugar,
  coalesce(c.pedidos, 0) AS pedidos, coalesce(c.total, 0) AS total, c.ultimo, u.created_at AS alta
  FROM (SELECT * FROM usuarios WHERE rol = 'cliente') u FULL JOIN ${COMPRAS} c ON c.correo = lower(u.email))`
const persona = (f: Record<string, any>): ClienteFila => ({
  clave: n(f.cuenta) ? `c${f.cuenta}` : `p${f.primero}`, nombre: f.nombre || 'Sin nombre', telefono: f.telefono ?? '', lugar: f.lugar ?? '', pedidos: n(f.pedidos), totalCentavos: n(f.total), ultimo: iso(f.ultimo), cuenta: !!n(f.cuenta),
})

export async function paginaClientes(payload: Payload, op: { q?: string; pagina?: number; orden?: 'recientes' | 'compran' }): Promise<PaginaClientes> {
  const q = (op.q ?? '').trim().slice(0, 80)
  const orden = op.orden === 'compran' ? 'compran' : 'recientes'
  const cifras = q.replace(/\D/g, '')
  const donde = q ? sql`WHERE ${parecido("coalesce(x.nombre, '') || ' ' || x.correo", q)} ${cifras.length >= 4 ? sql`OR regexp_replace(coalesce(x.telefono, ''), '\\D', '', 'g') LIKE ${'%' + cifras + '%'}` : sql``}` : sql``
  const pide = Math.max(1, Math.trunc(op.pagina ?? 1) || 1)
  const r = await correr(payload, sql`SELECT x.*, COUNT(*) OVER () AS cuantos FROM ${PERSONAS} x ${donde} ORDER BY ${orden === 'compran' ? sql`x.total DESC, x.ultimo DESC NULLS LAST` : sql`coalesce(x.ultimo, x.alta) DESC NULLS LAST`}, x.correo LIMIT ${POR_PAGINA} OFFSET ${(pide - 1) * POR_PAGINA}`)
  if (!r.length && pide > 1) return paginaClientes(payload, { ...op, pagina: 1 })
  const total = n(r[0]?.cuantos)
  return { q, orden, pagina: pide, paginas: Math.max(1, Math.ceil(total / POR_PAGINA)), total, filas: r.map(persona) }
}

export async function detalleCliente(payload: Payload, clave: string): Promise<DetalleCliente | null> {
  const m = /^([cp])(\d{1,9})$/.exec(clave)
  if (!m) return null
  const [f] = await correr(payload, sql`SELECT x.* FROM ${PERSONAS} x WHERE x.correo = (SELECT lower(${m[1] === 'c' ? sql`email` : sql`cliente_email`}) FROM ${m[1] === 'c' ? sql`usuarios` : sql`pedidos`} WHERE id = ${Number(m[2])} ${m[1] === 'c' ? sql`AND rol = 'cliente'` : sql``})`)
  if (!f) return null
  const [ped, gusta] = await Promise.all([
    correr(payload, sql`SELECT p.id, p.folio, p.estado, p.total_centavos, p.created_at, it.items FROM pedidos p ${ARTICULOS} WHERE lower(p.cliente_email) = ${f.correo} ORDER BY p.created_at DESC, p.id DESC LIMIT 50`),
    correr(payload, sql`SELECT i.producto_id AS id, MAX(i.nombre) AS nombre, MAX(pr.linea::text) AS linea, MAX(m.sizes_chica_filename) AS foto, SUM(i.cantidad) AS piezas FROM pedidos_items i JOIN pedidos p ON p.id = i._parent_id LEFT JOIN productos pr ON pr.id = i.producto_id LEFT JOIN medios m ON m.id = pr.foto_id
      WHERE lower(p.cliente_email) = ${f.correo} AND p.estado IN (${lista(VENDIDOS)}) GROUP BY i.producto_id ORDER BY piezas DESC, id LIMIT 5`),
  ])
  return {
    ...persona(f), email: f.correo, desde: iso(f.alta ?? ped.at(-1)?.created_at),
    compras: ped.map((p) => ({ id: n(p.id), folio: p.folio, estado: p.estado, totalCentavos: n(p.total_centavos), creado: iso(p.created_at), articulos: ((p.items ?? []) as Record<string, any>[]).map(articulo) })),
    lleva: gusta.map((g) => ({ id: n(g.id), nombre: g.nombre, linea: g.linea ?? '', foto: foto(g.foto), piezas: n(g.piezas) })),
  }
}

export async function buscarTodo(payload: Payload, texto: string, ve: { clientes: boolean }): Promise<ResultadosBusqueda> {
  const q = texto.trim().slice(0, 80)
  if (q.length < 2) return { pedidos: [], productos: [], clientes: [] }
  const { paginaPedidos } = await import('./datos')
  const [ped, pro, cli] = await Promise.all([
    paginaPedidos(payload, { vista: 'todos', q }),
    correr(payload, sql`SELECT ${COLUMNAS} FROM productos p LEFT JOIN medios m ON m.id = p.foto_id WHERE ${parecido('p.nombre', q)} ORDER BY p.nombre LIMIT 5`),
    ve.clientes ? paginaClientes(payload, { q }) : null,
  ])
  return {
    pedidos: ped.filas.slice(0, 5).map((p) => ({ id: p.id, folio: p.folio, cliente: p.cliente, estado: p.estado })),
    productos: pro.map(producto).map((p) => ({ id: p.id, nombre: p.nombre, linea: p.linea, foto: p.foto, stock: p.stock })),
    clientes: (cli?.filas ?? []).slice(0, 5).map((c) => ({ clave: c.clave, nombre: c.nombre, pedidos: c.pedidos })),
  }
}
