import { pagarConPayPal } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { esquemaFolio, manejar } from '@/servicios/http'

export const POST = (req: Request) =>
  manejar(async () => {
    const { folio } = esquemaFolio.parse(await req.json())
    const c = await contenedor()
    return { id: await pagarConPayPal(c.almacen, c.paypal, c.reloj, folio) }
  })
