import { z } from 'zod'
import { cambiarCampo } from '@/panel/acciones'
import { accion } from '@/panel/http'

const esquema = z.discriminatedUnion('campo', [
  z.object({ campo: z.literal('precio'), id: z.number().int().positive(), de: z.number(), a: z.number().min(1).max(100_000).multipleOf(0.01) }),
  z.object({ campo: z.literal('stock'), id: z.number().int().positive(), de: z.number(), a: z.number().int().min(0).max(100_000) }),
])

export const POST = accion('productos', 'editar', async (p, datos) => cambiarCampo(p, esquema.parse(datos)))
