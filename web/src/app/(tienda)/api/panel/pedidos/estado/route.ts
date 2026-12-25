import { z } from 'zod'
import { ESTADOS } from '@/comercio/tipos'
import { cambiarEstados } from '@/panel/acciones'
import { accion } from '@/panel/http'

const esquema = z.object({
  cambios: z.array(z.object({ id: z.number().int().positive(), de: z.enum(ESTADOS) })).min(1).max(50),
  a: z.enum(ESTADOS),
  paqueteria: z.string().trim().max(60).optional(),
  guia: z.string().trim().max(80).optional(),
  nota: z.string().trim().max(200).optional(),
})

export const POST = accion('pedidos', 'editar', async (p, datos) => {
  const d = esquema.parse(datos)
  return cambiarEstados(p, d.cambios, d.a, d)
})
