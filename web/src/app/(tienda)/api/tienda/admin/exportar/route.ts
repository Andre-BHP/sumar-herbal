import { z } from 'zod'
import { ESTADOS } from '@/comercio/tipos'
import { registrar } from '@/payload/colecciones/bitacora'
import { exportar, TIPOS_EXPORTACION } from '@/servicios/exportar'
import { manejar } from '@/servicios/http'
import { exigirPermiso, reqDe } from '@/servicios/personal'

const consulta = z.object({
  tipo: z.enum(TIPOS_EXPORTACION),
  desde: z.iso.date().optional(),
  hasta: z.iso.date().optional(),
  estado: z.enum(ESTADOS).optional(),
})

/** GET /api/tienda/admin/exportar?tipo=pedidos&desde=2026-12-01&hasta=2026-12-31&estado=pagado */
export const GET = (req: Request) =>
  manejar(async () => {
    const q = consulta.parse(Object.fromEntries(new URL(req.url).searchParams))
    const p = await exigirPermiso(q.tipo === 'clientes' ? 'clientes' : q.tipo, 'exportar')
    if (p instanceof Response) return p
    const archivo = await exportar(p.payload, q.tipo, {
      desde: q.desde ? new Date(`${q.desde}T00:00:00-06:00`) : null,
      hasta: q.hasta ? new Date(`${q.hasta}T23:59:59-06:00`) : null,
      estado: q.estado ?? null,
    })
    await registrar(await reqDe(p), { accion: 'exportar', coleccion: q.tipo, resumen: `Exportó ${q.tipo} a Excel${q.desde ? ` desde ${q.desde}` : ''}${q.hasta ? ` hasta ${q.hasta}` : ''}` })
    const nombre = `sumar-herbal-${q.tipo}-${new Date().toISOString().slice(0, 10)}.xlsx`
    return new Response(new Uint8Array(archivo), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${nombre}"`,
        'Cache-Control': 'no-store',
      },
    })
  })
