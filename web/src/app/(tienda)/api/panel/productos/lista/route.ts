import { z } from 'zod'
import { LINEAS } from '@/comercio/tipos'
import { paginaProductos } from '@/panel/catalogo'
import { accion } from '@/panel/http'

const esquema = z.object({ filtro: z.enum(['todos', 'poco', 'incompletos', ...LINEAS]), q: z.string().max(80), pagina: z.number().int().positive() })

export const POST = accion('productos', 'leer', async (p, datos) => paginaProductos(p.payload, esquema.parse(datos)))
