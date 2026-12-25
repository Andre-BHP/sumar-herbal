import { z } from 'zod'
import { guardarIntegrante } from '@/panel/ajustes'
import { accion } from '@/panel/http'

const base = { nombre: z.string().trim().min(2).max(120), rol: z.enum(['admin', 'ventas', 'almacen', 'cliente']) }
const esquema = z.union([
  z.object({ id: z.null(), ...base, email: z.email().max(200), clave: z.string().min(8).max(200) }),
  z.object({ id: z.number().int().positive(), ...base }),
])

export const POST = accion('personal', 'editar', async (p, datos) => {
  const { id, ...d } = esquema.parse(datos)
  return guardarIntegrante(p, id, d)
})
