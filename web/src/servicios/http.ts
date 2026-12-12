/** Utilidades de las rutas /api/tienda: validación con zod y traducción de errores del dominio. */
import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'
import { ErrorDominio } from '../comercio/errores'

export async function manejar(fn: () => Promise<unknown>): Promise<NextResponse> {
  try {
    const r = await fn()
    return r instanceof Response ? (r as NextResponse) : NextResponse.json(r)
  } catch (e) {
    if (e instanceof ZodError) {
      return NextResponse.json(
        { detail: 'Revisa los datos enviados', errores: e.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message })) },
        { status: 422 },
      )
    }
    if (e instanceof ErrorDominio) return NextResponse.json({ detail: e.message }, { status: e.codigo })
    console.error(e)
    return NextResponse.json({ detail: 'Algo salió mal. Intenta de nuevo.' }, { status: 500 })
  }
}

export const lineas = z
  .array(z.object({ productoId: z.number().int().positive(), cantidad: z.number().int().min(1).max(20) }))
  .min(1)
  .max(30)

export const esquemaPedido = z.object({
  lineas,
  cliente: z.object({
    nombre: z.string().trim().min(2).max(120),
    email: z.email().max(200),
    telefono: z.string().trim().min(10).max(20),
  }),
  envio: z.object({
    calle: z.string().trim().min(3).max(200),
    colonia: z.string().trim().min(2).max(120),
    ciudad: z.string().trim().min(2).max(120),
    estado: z.string().trim().min(2).max(80),
    cp: z.string().regex(/^\d{5}$/),
    referencias: z.string().max(300).optional().default(''),
  }),
  notas: z.string().max(500).optional(),
  cupon: z.string().trim().max(30).optional(),
})

export const esquemaFolio = z.object({ folio: z.string().trim().min(5).max(20) })
export const esquemaRastreo = esquemaFolio.extend({ email: z.email() })
