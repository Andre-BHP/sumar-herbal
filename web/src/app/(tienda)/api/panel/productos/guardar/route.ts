import { z } from 'zod'
import { LINEAS } from '@/comercio/tipos'
import { guardarProducto } from '@/panel/acciones'
import { accion } from '@/panel/http'
import { puede } from '@/payload/permisos'

const esquema = z.object({
  id: z.number().int().positive().nullable(),
  version: z.string().max(40).nullable(),
  /** Existencias que la persona tenía a la vista al cambiarlas. */
  habia: z.number().int().nullish(),
  datos: z
    .object({
      nombre: z.string().trim().min(2).max(160),
      linea: z.enum(LINEAS),
      precio: z.number().min(1).max(100_000),
      stock: z.number().int().min(0).max(100_000),
      stockMinimo: z.number().int().min(0).max(100_000),
      foto: z.number().int().positive().nullable(),
      descripcion: z.string().trim().max(2000),
      presentacion: z.string().trim().max(120),
      objetivo: z.string().trim().max(80),
      modoUso: z.string().trim().max(1000),
      ingredientes: z.string().trim().max(2000),
      varianteDe: z.number().int().positive().nullable(),
      activo: z.boolean(),
      ventaEnLinea: z.boolean(),
      destacado: z.boolean(),
    })
    .partial(),
})

export const POST = accion('productos', 'editar', async (p, datos) => {
  const d = esquema.parse(datos)
  if (d.id === null && !puede(p.user.rol, 'productos', 'crear')) return Response.json({ detail: 'Tu rol no tiene permiso para esto' }, { status: 403 })
  return guardarProducto(p, d.id, d.version, d.datos, d.habia)
})
