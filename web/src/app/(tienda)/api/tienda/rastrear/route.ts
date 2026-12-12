import { limite, revisarLimite } from '@/servicios/limite'
import { rastrear } from '@/comercio/casos'
import { NoEncontrado } from '@/comercio/errores'
import { contenedor } from '@/servicios/contenedor'
import { esquemaRastreo, manejar } from '@/servicios/http'
import { vistaPedido } from '@/servicios/vistas'

/** POST para que el correo no viaje en la URL. */
export const POST = (req: Request) =>
  manejar(async () => {
    revisarLimite(req, 'rastrearFallido')
    const d = esquemaRastreo.parse(await req.json())
    try {
      return vistaPedido(await rastrear((await contenedor()).almacen, d.folio, d.email))
    } catch (e) {
      if (e instanceof NoEncontrado) limite(req, 'rastrearFallido')
      throw e
    }
  })
