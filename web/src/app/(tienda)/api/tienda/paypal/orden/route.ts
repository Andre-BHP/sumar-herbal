import { limite } from '@/servicios/limite'
import { pagarConPayPal } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { esquemaFolio, manejar } from '@/servicios/http'

export const POST = (req: Request) =>
  manejar(async () => {
    limite(req, 'pago')
    const { folio } = esquemaFolio.parse(await req.json())
    const c = await contenedor()
    return { id: await pagarConPayPal(c.almacen, c.paypal, c.reloj, folio) }
  })
