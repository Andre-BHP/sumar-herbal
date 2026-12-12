/** Cifras del tablero del panel. Todo en SQL sobre PostgreSQL, con fechas en la hora de Guadalajara. */
import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { ESTADOS, type EstadoOrden } from '../comercio/tipos'

const ZONA = 'America/Mexico_City'
/** Estados que cuentan como venta: ya se cobró y no se devolvió. */
export const VENDIDOS: EstadoOrden[] = ['pagado', 'preparando', 'enviado', 'entregado']

export interface Barra {
  etiqueta: string
  desde: string
  centavos: number
  pedidos: number
}

export interface DatosTablero {
  porAtender: number
  porEstado: Record<EstadoOrden, number>
  hoy: { centavos: number; pedidos: number }
  semana: { centavos: number; pedidos: number; anterior: number }
  mes: { centavos: number; pedidos: number; anterior: number }
  ticketPromedio: number
  porDia: Barra[]
  porSemana: Barra[]
  pocoStock: { id: number; nombre: string; linea: string; stock: number; minimo: number }[]
  masVendidos: { id: number; nombre: string; unidades: number; centavos: number }[]
}

const filas = <T>(r: any): T[] => (r.rows ?? r) as T[]
const n = (v: unknown) => Number(v ?? 0)

export async function datosTablero(payload: Payload, ahora = new Date()): Promise<DatosTablero> {
  const db = (payload.db as any).drizzle
  const vendidos = sql.raw(VENDIDOS.map((e) => `'${e}'`).join(','))
  const t = ahora.toISOString()

  const [estados, periodos, dias, semanas, poco, top] = await Promise.all([
    db.execute(sql`SELECT estado, COUNT(*) AS n FROM pedidos GROUP BY estado`),
    db.execute(sql`
      WITH base AS (
        SELECT total_centavos, (pagado_en AT TIME ZONE ${ZONA}) AS f FROM pedidos
        WHERE estado IN (${vendidos}) AND pagado_en IS NOT NULL
      ), ref AS (SELECT (${t}::timestamptz AT TIME ZONE ${ZONA}) AS r)
      SELECT
        COALESCE(SUM(total_centavos) FILTER (WHERE f::date = r::date), 0) AS hoy_c,
        COUNT(*) FILTER (WHERE f::date = r::date) AS hoy_n,
        COALESCE(SUM(total_centavos) FILTER (WHERE f > r - interval '7 days'), 0) AS sem_c,
        COUNT(*) FILTER (WHERE f > r - interval '7 days') AS sem_n,
        COALESCE(SUM(total_centavos) FILTER (WHERE f > r - interval '14 days' AND f <= r - interval '7 days'), 0) AS sem_ant,
        COALESCE(SUM(total_centavos) FILTER (WHERE date_trunc('month', f) = date_trunc('month', r)), 0) AS mes_c,
        COUNT(*) FILTER (WHERE date_trunc('month', f) = date_trunc('month', r)) AS mes_n,
        COALESCE(SUM(total_centavos) FILTER (WHERE date_trunc('month', f) = date_trunc('month', r - interval '1 month') AND f <= r - interval '1 month'), 0) AS mes_ant,
        COALESCE(AVG(total_centavos) FILTER (WHERE f > r - interval '30 days'), 0) AS ticket
      FROM base, ref`),
    db.execute(sql`
      WITH ref AS (SELECT (${t}::timestamptz AT TIME ZONE ${ZONA})::date AS r),
      d AS (SELECT generate_series(r - 13, r, interval '1 day')::date AS dia FROM ref)
      SELECT d.dia, COALESCE(SUM(p.total_centavos), 0) AS c, COUNT(p.id) AS n FROM d
      LEFT JOIN pedidos p ON (p.pagado_en AT TIME ZONE ${ZONA})::date = d.dia AND p.estado IN (${vendidos})
      GROUP BY d.dia ORDER BY d.dia`),
    db.execute(sql`
      WITH ref AS (SELECT date_trunc('week', ${t}::timestamptz AT TIME ZONE ${ZONA})::date AS r),
      s AS (SELECT generate_series(r - 49, r, interval '7 days')::date AS lunes FROM ref)
      SELECT s.lunes, COALESCE(SUM(p.total_centavos), 0) AS c, COUNT(p.id) AS n FROM s
      LEFT JOIN pedidos p ON date_trunc('week', p.pagado_en AT TIME ZONE ${ZONA})::date = s.lunes AND p.estado IN (${vendidos})
      GROUP BY s.lunes ORDER BY s.lunes`),
    db.execute(sql`
      SELECT id, nombre, linea::text AS linea, stock, COALESCE(stock_minimo, 5) AS minimo FROM productos
      WHERE activo = true AND stock <= COALESCE(stock_minimo, 5) ORDER BY stock ASC, nombre LIMIT 8`),
    db.execute(sql`
      SELECT i.producto_id AS id, MAX(i.nombre) AS nombre, SUM(i.cantidad) AS u, SUM(i.cantidad * i.precio_unitario_centavos) AS c
      FROM pedidos_items i JOIN pedidos o ON o.id = i._parent_id
      WHERE o.estado IN (${vendidos}) AND o.pagado_en > ${t}::timestamptz - interval '30 days'
      GROUP BY i.producto_id ORDER BY u DESC, c DESC LIMIT 5`),
  ])

  const porEstado = Object.fromEntries(ESTADOS.map((e) => [e, 0])) as Record<EstadoOrden, number>
  for (const f of filas<{ estado: EstadoOrden; n: string }>(estados)) porEstado[f.estado] = n(f.n)
  const p = filas<Record<string, string>>(periodos)[0] ?? {}
  const corta = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const barra = (f: { dia?: string; lunes?: string; c: string; n: string }): Barra => {
    const desde = new Date(f.dia ?? f.lunes!)
    return { etiqueta: corta.format(desde), desde: desde.toISOString().slice(0, 10), centavos: n(f.c), pedidos: n(f.n) }
  }
  return {
    porAtender: porEstado.pagado + porEstado.preparando,
    porEstado,
    hoy: { centavos: n(p.hoy_c), pedidos: n(p.hoy_n) },
    semana: { centavos: n(p.sem_c), pedidos: n(p.sem_n), anterior: n(p.sem_ant) },
    mes: { centavos: n(p.mes_c), pedidos: n(p.mes_n), anterior: n(p.mes_ant) },
    ticketPromedio: Math.round(n(p.ticket)),
    porDia: filas<any>(dias).map(barra),
    porSemana: filas<any>(semanas).map(barra),
    pocoStock: filas<any>(poco).map((f) => ({ id: n(f.id), nombre: f.nombre, linea: f.linea, stock: n(f.stock), minimo: n(f.minimo) })),
    masVendidos: filas<any>(top).map((f) => ({ id: n(f.id), nombre: f.nombre, unidades: n(f.u), centavos: n(f.c) })),
  }
}

/** «+12 % contra la semana anterior» en palabras, no solo con flecha de color. */
export function comparar(actual: number, anterior: number, periodo: string): string {
  if (anterior === 0) return actual === 0 ? `Igual que ${periodo}` : `Sin ventas ${periodo}`
  const cambio = Math.round(((actual - anterior) / anterior) * 100)
  if (cambio === 0) return `Igual que ${periodo}`
  return `${cambio > 0 ? '+' : '−'}${Math.abs(cambio)} % contra ${periodo}`
}
