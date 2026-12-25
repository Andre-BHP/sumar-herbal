import { z } from 'zod'
import { paginaClientes } from '@/panel/catalogo'
import { accion } from '@/panel/http'

const esquema = z.object({ orden: z.enum(['recientes', 'compran']), q: z.string().max(80), pagina: z.number().int().positive() })

export const POST = accion('clientes', 'leer', async (p, datos) => paginaClientes(p.payload, esquema.parse(datos)))
