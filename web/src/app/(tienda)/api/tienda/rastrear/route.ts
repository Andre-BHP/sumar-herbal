import { limite } from '@/servicios/limite'
import { rastrear } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { esquemaRastreo, manejar } from '@/servicios/http'
import { vistaPedido } from '@/servicios/vistas'

/** POST para que el correo no viaje en la URL. */
export const POST = (req: Request) =>
  manejar(async () => {
    limite(req, 'rastrear')
    const d = esquemaRastreo.parse(await req.json())
    return vistaPedido(await rastrear((await contenedor()).almacen, d.folio, d.email))
  })
