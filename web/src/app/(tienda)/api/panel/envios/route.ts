import { z } from 'zod'
import { guardarTarifas } from '@/panel/ajustes'
import { accion } from '@/panel/http'
import { ESTADOS_MX } from '@/payload/globales/envio'

const costo = z.number().min(0).max(10_000)
const gratis = z.number().min(0).max(1_000_000).nullable()
const esquema = z.object({
  costo,
  gratisDesde: gratis,
  paqueteria: z.string().trim().max(60),
  zonas: z.array(z.object({ nombre: z.string().trim().min(1).max(60), costo, gratisDesde: gratis, estados: z.array(z.enum(ESTADOS_MX)).min(1) })).max(32),
})

export const POST = accion('envio', 'editar', async (p, datos) => guardarTarifas(p, esquema.parse(datos)))
