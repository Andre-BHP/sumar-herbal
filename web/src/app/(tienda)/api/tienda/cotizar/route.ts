import { limite } from '@/servicios/limite'
import { cotizarCarrito } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { lineas, manejar } from '@/servicios/http'
import { z } from 'zod'

export const POST = (req: Request) =>
  manejar(async () => {
    limite(req, 'cotizar')
    const d = z
      .object({ lineas, estado: z.string().trim().max(60).optional(), cupon: z.string().trim().max(30).optional(), email: z.email().optional() })
      .parse(await req.json())
    return cotizarCarrito((await contenedor()).almacen, d.lineas, { estado: d.estado, cupon: d.cupon, email: d.email })
  })
