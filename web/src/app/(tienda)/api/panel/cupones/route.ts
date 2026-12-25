import { z } from 'zod'
import { TIPOS_CUPON } from '@/comercio/tipos'
import { guardarCupon } from '@/panel/ajustes'
import { accion } from '@/panel/http'

const opcional = z.number().int().min(1).max(100_000).nullable()
const esquema = z.object({
  id: z.number().int().positive().nullable(),
  datos: z
    .object({
      codigo: z.string().trim().toUpperCase().regex(/^[A-Z0-9Ñ_-]{3,30}$/),
      tipo: z.enum(TIPOS_CUPON),
      valor: z.number().min(0).max(100_000),
      minimo: z.number().min(0).max(1_000_000),
      usosMaximos: opcional,
      usosPorCliente: opcional,
      desde: z.iso.datetime().nullable(),
      hasta: z.iso.datetime().nullable(),
      activo: z.boolean(),
      nota: z.string().trim().max(200),
    })
    .partial(),
})

export const POST = accion('cupones', 'editar', async (p, datos) => {
  const d = esquema.parse(datos)
  return guardarCupon(p, d.id, d.datos)
})
