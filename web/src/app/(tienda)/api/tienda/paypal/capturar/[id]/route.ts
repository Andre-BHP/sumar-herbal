import { capturarPayPal } from '@/comercio/casos'
import { limite } from '@/servicios/limite'
import { contenedor } from '@/servicios/contenedor'
import { manejar } from '@/servicios/http'

export const POST = (req: Request, ctx: { params: Promise<{ id: string }> }) =>
  manejar(async () => {
    limite(req, 'pago')
    const { id } = await ctx.params
    const c = await contenedor()
    return capturarPayPal(c, c.paypal, id)
  })
