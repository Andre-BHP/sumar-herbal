import { z } from 'zod'
import { buscarTodo } from '@/panel/catalogo'
import { accion } from '@/panel/http'
import { puede } from '@/payload/permisos'

/** Va por POST para que lo que se busca (nombres, teléfonos) no quede en direcciones ni registros. */
export const POST = accion('pedidos', 'leer', async (p, datos) => buscarTodo(p.payload, z.object({ q: z.string().max(80) }).parse(datos).q, { clientes: puede(p.user.rol, 'clientes', 'leer') }))
