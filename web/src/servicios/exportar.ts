/**
 * Exportar a Excel (exceljs, MIT). Números como números, fechas como fechas, formato de moneda y
 * encabezado fijo. Los textos que empiezan con = + - @ se escriben como texto para evitar inyección
 * de fórmulas. A clientes solo van nombre, correo y totales: sin teléfono ni dirección (des-003).
 */
import ExcelJS from 'exceljs'
import type { Payload, Where } from 'payload'
import { ETIQUETAS_ESTADO } from '../payload/colecciones/pedidos'
import type { EstadoOrden } from '../comercio/tipos'

export const TIPOS_EXPORTACION = ['pedidos', 'productos', 'clientes'] as const
export type TipoExportacion = (typeof TIPOS_EXPORTACION)[number]

/** Neutraliza fórmulas: '=HYPERLINK(...)' queda como texto. */
export const seguro = (v: unknown): string | number | Date | null => {
  if (v == null) return null
  if (typeof v === 'number' || v instanceof Date) return v
  const t = String(v)
  return /^[=+\-@\t\r]/.test(t) ? `'${t}` : t
}

const MONEDA = '"$"#,##0.00'

type Columna = { header: string; key: string; width: number; style?: Partial<ExcelJS.Style> }

function hoja(libro: ExcelJS.Workbook, nombre: string, columnas: Columna[], filas: Record<string, unknown>[]) {
  const h = libro.addWorksheet(nombre, { views: [{ state: 'frozen', ySplit: 1 }] })
  h.columns = columnas
  h.getRow(1).font = { bold: true }
  for (const f of filas) h.addRow(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, seguro(v)])))
  h.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columnas.length } }
  return h
}

export interface FiltroExportacion {
  desde?: Date | null
  hasta?: Date | null
  estado?: EstadoOrden | null
}

export async function exportar(payload: Payload, tipo: TipoExportacion, f: FiltroExportacion = {}): Promise<Buffer> {
  const libro = new ExcelJS.Workbook()
  libro.creator = 'Sumar Herbal'
  libro.created = new Date()
  const fecha = { numFmt: 'yyyy-mm-dd hh:mm' }

  if (tipo === 'pedidos') {
    const where: Where[] = []
    if (f.desde) where.push({ createdAt: { greater_than_equal: f.desde.toISOString() } })
    if (f.hasta) where.push({ createdAt: { less_than_equal: f.hasta.toISOString() } })
    if (f.estado) where.push({ estado: { equals: f.estado } })
    const r = await payload.find({ collection: 'pedidos', where: where.length ? { and: where } : {}, sort: '-createdAt', pagination: false, depth: 0, overrideAccess: true })
    const docs = r.docs as any[]
    hoja(
      libro,
      'Pedidos',
      [
        { header: 'Folio', key: 'folio', width: 16 },
        { header: 'Creado', key: 'creado', width: 18, style: fecha },
        { header: 'Pagado', key: 'pagado', width: 18, style: fecha },
        { header: 'Estado', key: 'estado', width: 20 },
        { header: 'Cliente', key: 'cliente', width: 28 },
        { header: 'Correo', key: 'correo', width: 30 },
        { header: 'Ciudad', key: 'ciudad', width: 18 },
        { header: 'Estado de envío', key: 'estadoEnvio', width: 18 },
        { header: 'Subtotal', key: 'subtotal', width: 12, style: { numFmt: MONEDA } },
        { header: 'Descuento', key: 'descuento', width: 12, style: { numFmt: MONEDA } },
        { header: 'Cupón', key: 'cupon', width: 14 },
        { header: 'Envío', key: 'envio', width: 12, style: { numFmt: MONEDA } },
        { header: 'Total', key: 'total', width: 12, style: { numFmt: MONEDA } },
        { header: 'Paquetería', key: 'paqueteria', width: 14 },
        { header: 'Guía', key: 'guia', width: 20 },
      ],
      docs.map((d) => ({
        folio: d.folio,
        creado: new Date(d.createdAt),
        pagado: d.pagadoEn ? new Date(d.pagadoEn) : null,
        estado: ETIQUETAS_ESTADO[d.estado as EstadoOrden] ?? d.estado,
        cliente: d.cliente?.nombre,
        correo: d.cliente?.email,
        ciudad: d.envio?.ciudad,
        estadoEnvio: d.envio?.estado,
        subtotal: d.subtotalCentavos / 100,
        descuento: (d.descuentoCentavos ?? 0) / 100,
        cupon: d.cuponCodigo,
        envio: d.envioCentavos / 100,
        total: d.totalCentavos / 100,
        paqueteria: d.paqueteria,
        guia: d.guia,
      })),
    )
    hoja(
      libro,
      'Productos vendidos',
      [
        { header: 'Folio', key: 'folio', width: 16 },
        { header: 'Producto', key: 'producto', width: 40 },
        { header: 'Cantidad', key: 'cantidad', width: 10 },
        { header: 'Precio unitario', key: 'precio', width: 14, style: { numFmt: MONEDA } },
        { header: 'Importe', key: 'importe', width: 14, style: { numFmt: MONEDA } },
      ],
      docs.flatMap((d) =>
        (d.items ?? []).map((i: any) => ({
          folio: d.folio,
          producto: i.nombre,
          cantidad: i.cantidad,
          precio: i.precioUnitarioCentavos / 100,
          importe: (i.precioUnitarioCentavos * i.cantidad) / 100,
        })),
      ),
    )
  }

  if (tipo === 'productos') {
    const r = await payload.find({ collection: 'productos', sort: 'posicion', pagination: false, depth: 0, overrideAccess: true })
    hoja(
      libro,
      'Productos',
      [
        { header: 'Nombre', key: 'nombre', width: 40 },
        { header: 'Línea', key: 'linea', width: 16 },
        { header: 'Presentación', key: 'presentacion', width: 18 },
        { header: 'Precio', key: 'precio', width: 12, style: { numFmt: MONEDA } },
        { header: 'Existencias', key: 'stock', width: 12 },
        { header: 'Avisar con', key: 'minimo', width: 12 },
        { header: 'Se paga en línea', key: 'enLinea', width: 16 },
        { header: 'Visible', key: 'activo', width: 10 },
      ],
      (r.docs as any[]).map((p) => ({
        nombre: p.nombre,
        linea: p.linea,
        presentacion: p.presentacion,
        precio: p.precio,
        stock: p.stock,
        minimo: p.stockMinimo ?? 5,
        enLinea: p.ventaEnLinea ? 'Sí' : 'No (WhatsApp)',
        activo: p.activo ? 'Sí' : 'No',
      })),
    )
  }

  if (tipo === 'clientes') {
    const db = (payload.db as any).drizzle
    const { sql } = await import('@payloadcms/db-postgres')
    const r = await db.execute(sql`
      SELECT lower(o.cliente_email) AS correo, MAX(o.cliente_nombre) AS nombre, COUNT(*) AS pedidos,
             SUM(o.total_centavos) AS total, MAX(o.pagado_en) AS ultimo, BOOL_OR(o.usuario_id IS NOT NULL) AS cuenta
      FROM pedidos o WHERE o.estado IN ('pagado','preparando','enviado','entregado')
      GROUP BY lower(o.cliente_email) ORDER BY total DESC`)
    hoja(
      libro,
      'Clientes',
      [
        { header: 'Nombre', key: 'nombre', width: 28 },
        { header: 'Correo', key: 'correo', width: 32 },
        { header: 'Con cuenta', key: 'cuenta', width: 12 },
        { header: 'Pedidos pagados', key: 'pedidos', width: 16 },
        { header: 'Total comprado', key: 'total', width: 16, style: { numFmt: MONEDA } },
        { header: 'Último pedido', key: 'ultimo', width: 18, style: fecha },
      ],
      ((r.rows ?? r) as any[]).map((c) => ({
        nombre: c.nombre,
        correo: c.correo,
        cuenta: c.cuenta ? 'Sí' : 'No',
        pedidos: Number(c.pedidos),
        total: Number(c.total) / 100,
        ultimo: c.ultimo ? new Date(c.ultimo) : null,
      })),
    )
  }

  return Buffer.from(await libro.xlsx.writeBuffer())
}
