import { z } from 'zod'
import { paginaPedidos } from '@/panel/datos'
import { accion } from '@/panel/http'
import { VISTAS } from '@/panel/tipos'

const esquema = z.object({ vista: z.enum(VISTAS), q: z.string().max(80), pagina: z.number().int().positive() })

export const POST = accion('pedidos', 'leer', async (p, datos) => paginaPedidos(p.payload, esquema.parse(datos)))
