import { capturarPayPal } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { manejar } from '@/servicios/http'

export const POST = (_req: Request, ctx: { params: Promise<{ id: string }> }) =>
  manejar(async () => {
    const { id } = await ctx.params
    const c = await contenedor()
    return capturarPayPal(c, c.paypal, id)
  })
