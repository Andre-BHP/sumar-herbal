import { limite } from '@/servicios/limite'
import { pagarConStripe } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { esquemaFolio, manejar } from '@/servicios/http'

export const POST = (req: Request) =>
  manejar(async () => {
    limite(req, 'pago')
    const { folio } = esquemaFolio.parse(await req.json())
    const c = await contenedor()
    return { clientSecret: await pagarConStripe(c.almacen, c.stripe, c.reloj, folio) }
  })
