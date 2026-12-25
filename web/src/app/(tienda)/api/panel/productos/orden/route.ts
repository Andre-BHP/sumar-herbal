import { z } from 'zod'
import { LINEAS } from '@/comercio/tipos'
import { ordenar } from '@/panel/acciones'
import { accion } from '@/panel/http'

const esquema = z.object({ linea: z.enum(LINEAS), ids: z.array(z.number().int().positive()).min(1).max(1000) })

export const POST = accion('productos', 'editar', async (p, datos) => {
  const d = esquema.parse(datos)
  return ordenar(p, d.linea, d.ids)
})
