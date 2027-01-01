/**
 * Lecturas del panel. SQL directo sobre PostgreSQL: una consulta por bloque, solo las columnas que se
 * pintan y nada de consultas una por una dentro de una lista. El permiso se revisa antes de llamarlas.
 */
import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import type { EstadoOrden } from '../comercio/tipos'
import { VENDIDOS } from '../servicios/tablero'
import type { Articulo, DatosHoy, DetallePedido, Dia, FilaPedido, Movimiento, PaginaPedidos, Vista } from './tipos'

const ZONA = 'America/Mexico_City'
type SQL = ReturnType<typeof sql>
type Fila = Record<string, any>
export const n = (v: unknown) => Number(v ?? 0)
export const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : '')

export async function correr(payload: Payload, q: SQL): Promise<Fila[]> {
  // En desarrollo Payload suelta la conexión un instante cada vez que se compila una pantalla.
  for (let i = 0; !(payload.db as any).drizzle && i < 50; i++) await new Promise((k) => setTimeout(k, 100))
  const r = await (payload.db as any).drizzle.execute(q)
  return (r.rows ?? r) as Fila[]
}

export const foto = (archivo?: string | null) => (archivo ? `/api/medios/file/${encodeURIComponent(archivo)}` : null)
export const lista = (e: readonly EstadoOrden[]) => sql.raw(e.map((x) => `'${x}'`).join(','))

/** Texto de búsqueda para comparar con `sin_acentos`, sin que % ni _ sirvan de comodín. */
export const con = (q: string) => `%${q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[%_\\]/g, '\\$&')}%`

export const ARTICULOS = sql`LEFT JOIN LATERAL (
  SELECT json_agg(json_build_object('id', i.producto_id, 'nombre', i.nombre, 'cantidad', i.cantidad, 'linea', pr.linea, 'foto', m.sizes_chica_filename, 'precio', i.precio_unitario_centavos) ORDER BY i._order) AS items, SUM(i.cantidad) AS piezas
  FROM pedidos_items i LEFT JOIN productos pr ON pr.id = i.producto_id LEFT JOIN medios m ON m.id = pr.foto_id
  WHERE i._parent_id = p.id) it ON true`
const COLUMNAS = sql`p.id, p.folio, p.estado, p.cliente_nombre, p.cliente_telefono, p.envio_ciudad, p.envio_estado, p.total_centavos, p.created_at, p.pagado_en, p.enviado_en, p.entregado_en, p.updated_at, p.paqueteria, p.guia, it.items, it.piezas`

const desde = (f: Fila) =>
  iso(f.estado === 'entregado' ? f.entregado_en : f.estado === 'enviado' ? f.enviado_en : f.estado === 'pagado' || f.estado === 'preparando' ? f.pagado_en : f.estado === 'pendiente' ? f.created_at : f.updated_at) || iso(f.created_at)

export const articulo = (i: Fila): Articulo => ({ id: n(i.id), nombre: i.nombre, cantidad: n(i.cantidad), linea: i.linea ?? '', foto: foto(i.foto) })
const fila = (f: Fila): FilaPedido => ({
  id: n(f.id), folio: f.folio, estado: f.estado, cliente: f.cliente_nombre, telefono: f.cliente_telefono, ciudad: f.envio_ciudad, estadoEnvio: f.envio_estado,
  totalCentavos: n(f.total_centavos), desde: desde(f), creado: iso(f.created_at), piezas: n(f.piezas), articulos: ((f.items ?? []) as Fila[]).map(articulo),
  paqueteria: f.paqueteria ?? '', guia: f.guia ?? '',
})

/** Cuántos pedidos hay en cada vista. */
async function cuentas(payload: Payload): Promise<Record<Vista, number>> {
  const r = await correr(payload, sql`SELECT estado, COUNT(*) AS n FROM pedidos GROUP BY estado`)
  const c = Object.fromEntries(r.map((f) => [f.estado, n(f.n)])) as Partial<Record<EstadoOrden, number>>
  return { preparar: c.pagado ?? 0, enviar: c.preparando ?? 0, enviados: (c.enviado ?? 0) + (c.entregado ?? 0), todos: r.reduce((s, f) => s + n(f.n), 0) }
}

/** Los que esperan algo de quien atiende: el número junto a «Pedidos» en la navegación. */
export const porAtender = async (payload: Payload): Promise<number> =>
  n((await correr(payload, sql`SELECT COUNT(*) AS n FROM pedidos WHERE estado IN ('pagado','preparando')`))[0]?.n)

const enEspera = (payload: Payload, estado: EstadoOrden, limite: number) =>
  correr(payload, sql`SELECT ${COLUMNAS} FROM (SELECT * FROM pedidos WHERE estado = ${estado} ORDER BY pagado_en NULLS LAST, id LIMIT ${limite}) p ${ARTICULOS} ORDER BY p.pagado_en NULLS LAST, p.id`)

export async function datosHoy(payload: Payload, op: { movimientos: boolean; ahora?: Date; limite?: number }): Promise<DatosHoy> {
  const t = (op.ahora ?? new Date()).toISOString()
  const lim = op.limite ?? 6
  const v = lista(VENDIDOS)
  const [c, prep, env, per, dias, bajas, top, mov] = await Promise.all([
    cuentas(payload),
    enEspera(payload, 'pagado', lim),
    enEspera(payload, 'preparando', lim),
    correr(payload, sql`
      WITH r AS (SELECT ${t}::timestamptz AS ya, (${t}::timestamptz AT TIME ZONE ${ZONA}) AS l),
      b AS (SELECT total_centavos AS c, pagado_en AS f, (pagado_en AT TIME ZONE ${ZONA}) AS l FROM pedidos, r
            WHERE pagado_en > r.ya - interval '63 days' AND pagado_en <= r.ya AND estado IN (${v}))
      SELECT
        COALESCE(SUM(c) FILTER (WHERE b.l::date = r.l::date), 0) AS hoy_c, COUNT(*) FILTER (WHERE b.l::date = r.l::date) AS hoy_n,
        COALESCE(SUM(c) FILTER (WHERE b.l::date = r.l::date - 1 AND b.l <= r.l - interval '1 day'), 0) AS hoy_a,
        COALESCE(SUM(c) FILTER (WHERE b.l > r.l - interval '7 days'), 0) AS sem_c, COUNT(*) FILTER (WHERE b.l > r.l - interval '7 days') AS sem_n,
        COALESCE(SUM(c) FILTER (WHERE b.l > r.l - interval '14 days' AND b.l <= r.l - interval '7 days'), 0) AS sem_a,
        COALESCE(SUM(c) FILTER (WHERE date_trunc('month', b.l) = date_trunc('month', r.l)), 0) AS mes_c,
        COUNT(*) FILTER (WHERE date_trunc('month', b.l) = date_trunc('month', r.l)) AS mes_n,
        COALESCE(SUM(c) FILTER (WHERE date_trunc('month', b.l) = date_trunc('month', r.l - interval '1 month') AND b.l <= r.l - interval '1 month'), 0) AS mes_a
      FROM b, r`),
    correr(payload, sql`
      WITH r AS (SELECT (${t}::timestamptz AT TIME ZONE ${ZONA})::date AS h),
      s AS (SELECT (pagado_en AT TIME ZONE ${ZONA})::date AS d, SUM(total_centavos) AS c, COUNT(*) AS n FROM pedidos
            WHERE pagado_en > ${t}::timestamptz - interval '92 days' AND estado IN (${v}) GROUP BY 1)
      SELECT to_char(g, 'YYYY-MM-DD') AS dia, COALESCE(s.c, 0) AS c, COALESCE(s.n, 0) AS n
      FROM r, generate_series(r.h - 90, r.h, interval '1 day') g LEFT JOIN s ON s.d = g::date ORDER BY g`),
    correr(payload, sql`
      SELECT p.id, p.nombre, p.linea::text AS linea, p.stock, COALESCE(p.stock_minimo, 5) AS minimo, m.sizes_chica_filename AS foto
      FROM productos p LEFT JOIN medios m ON m.id = p.foto_id
      WHERE p.activo = true AND p.stock <= COALESCE(p.stock_minimo, 5) ORDER BY p.stock, p.nombre LIMIT 6`),
    correr(payload, sql`
      SELECT t.id, t.u, p.nombre, p.linea::text AS linea, m.sizes_chica_filename AS foto FROM (
        SELECT i.producto_id AS id, SUM(i.cantidad) AS u FROM pedidos o JOIN pedidos_items i ON i._parent_id = o.id
        WHERE o.pagado_en > ${t}::timestamptz - interval '30 days' AND o.estado IN (${v}) GROUP BY 1 ORDER BY u DESC, id LIMIT 5) t
      JOIN productos p ON p.id = t.id LEFT JOIN medios m ON m.id = p.foto_id ORDER BY t.u DESC, t.id`),
    op.movimientos ? movimientos(payload, 7) : null,
  ])
  const p = per[0] ?? {}
  return {
    porPreparar: { total: c.preparar, filas: prep.map(fila) },
    porEnviar: { total: c.enviar, filas: env.map(fila) },
    hoy: { centavos: n(p.hoy_c), pedidos: n(p.hoy_n), anterior: n(p.hoy_a) },
    semana: { centavos: n(p.sem_c), pedidos: n(p.sem_n), anterior: n(p.sem_a) },
    mes: { centavos: n(p.mes_c), pedidos: n(p.mes_n), anterior: n(p.mes_a) },
    dias: dias.map((d): Dia => ({ dia: d.dia, centavos: n(d.c), pedidos: n(d.n) })),
    bajas: bajas.map((b) => ({ id: n(b.id), nombre: b.nombre, linea: b.linea, foto: foto(b.foto), stock: n(b.stock), minimo: n(b.minimo) })),
    vendidos: top.map((b) => ({ id: n(b.id), nombre: b.nombre, linea: b.linea, foto: foto(b.foto), piezas: n(b.u) })),
    movimientos: mov,
  }
}

export async function movimientos(payload: Payload, limite: number): Promise<Movimiento[]> {
  const r = await correr(payload, sql`SELECT id, nombre_usuario, accion, coleccion, documento, resumen, cambios, created_at FROM bitacora ORDER BY created_at DESC, id DESC LIMIT ${limite}`)
  return r.map((m) => ({ id: n(m.id), quien: m.nombre_usuario ?? 'Alguien', accion: m.accion, coleccion: m.coleccion ?? '', documento: m.documento, resumen: m.resumen ?? '', cambios: m.cambios, fecha: iso(m.created_at) }))
}

const EN_VISTA: Record<Vista, SQL> = {
  preparar: sql`p.estado = 'pagado'`,
  enviar: sql`p.estado = 'preparando'`,
  enviados: sql`p.estado IN ('enviado','entregado')`,
  todos: sql`true`,
}
/** Lo que espera va del más viejo al más nuevo; lo demás, al revés. */
const ORDEN: Record<Vista, SQL> = {
  preparar: sql`p.pagado_en NULLS LAST, p.id`,
  enviar: sql`p.pagado_en NULLS LAST, p.id`,
  enviados: sql`p.enviado_en DESC NULLS LAST, p.id DESC`,
  todos: sql`p.created_at DESC, p.id DESC`,
}
export const POR_PAGINA = 25

export async function paginaPedidos(payload: Payload, op: { vista: Vista; q?: string; pagina?: number }): Promise<PaginaPedidos> {
  const q = (op.q ?? '').trim().slice(0, 80)
  const cifras = q.replace(/\D/g, '')
  // Con cuatro cifras o más también se busca el teléfono, escrito como sea.
  const busca = !q
    ? sql``
    : sql`AND (sin_acentos(translate(p.folio || ' ' || p.cliente_nombre, 'ÁÉÍÓÚÜÑ', 'aeiouun')) LIKE ${con(q)} ${cifras.length >= 4 && !/[a-z]/i.test(q) ? sql`OR regexp_replace(p.cliente_telefono, '\D', '', 'g') LIKE ${'%' + cifras + '%'}` : sql``})`
  const donde = sql`WHERE ${EN_VISTA[op.vista]} ${busca}`
  const [c, t] = await Promise.all([cuentas(payload), q ? correr(payload, sql`SELECT COUNT(*) AS n FROM pedidos p ${donde}`) : null])
  const total = t ? n(t[0]?.n) : c[op.vista]
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const pagina = Math.min(Math.max(1, Math.trunc(op.pagina ?? 1) || 1), paginas)
  const r = await correr(payload, sql`
    SELECT ${COLUMNAS} FROM (SELECT p.* FROM pedidos p ${donde} ORDER BY ${ORDEN[op.vista]} LIMIT ${POR_PAGINA} OFFSET ${(pagina - 1) * POR_PAGINA}) p ${ARTICULOS} ORDER BY ${ORDEN[op.vista]}`)
  return { vista: op.vista, q, pagina, paginas, total, cuentas: c, filas: r.map(fila) }
}

export async function detallePedido(payload: Payload, id: number, op: { pago: boolean }): Promise<DetallePedido | null> {
  const [r, h, g] = await Promise.all([
    correr(payload, sql`
      SELECT ${COLUMNAS}, p.cliente_email, p.envio_calle, p.envio_colonia, p.envio_cp, p.envio_referencias, p.notas, p.subtotal_centavos, p.descuento_centavos, p.envio_centavos, p.cupon_codigo
      FROM pedidos p ${ARTICULOS} WHERE p.id = ${id}`),
    correr(payload, sql`SELECT a, por, fecha, nota FROM pedidos_historial WHERE _parent_id = ${id} ORDER BY _order`),
    op.pago ? correr(payload, sql`SELECT proveedor, COALESCE(captura_id, referencia) AS ref FROM pagos WHERE pedido_id = ${id} AND estado IN ('capturado','reembolsado','capturado_sin_stock') ORDER BY id DESC LIMIT 1`) : [],
  ])
  const f = r[0]
  if (!f) return null
  return {
    ...fila(f),
    articulos: ((f.items ?? []) as Fila[]).map((i) => ({ ...articulo(i), precioCentavos: n(i.precio) })),
    email: f.cliente_email, calle: f.envio_calle, colonia: f.envio_colonia, cp: f.envio_cp, referencias: f.envio_referencias ?? '', notas: f.notas ?? '',
    subtotalCentavos: n(f.subtotal_centavos), descuentoCentavos: n(f.descuento_centavos), envioCentavos: n(f.envio_centavos), cupon: f.cupon_codigo ?? null,
    historial: h.map((x) => ({ a: x.a, por: x.por, fecha: iso(x.fecha), nota: x.nota ?? null })),
    pago: g[0] ? { proveedor: g[0].proveedor === 'paypal' ? 'PayPal' : 'Stripe', referencia: g[0].ref } : null,
  }
}

export async function paqueteriaHabitual(payload: Payload): Promise<string> {
  const g = (await payload.findGlobal({ slug: 'envio', depth: 0 })) as { paqueteria?: string | null }
  return g?.paqueteria ?? ''
}
