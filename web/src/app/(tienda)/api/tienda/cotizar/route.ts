import { cotizarCarrito } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { lineas, manejar } from '@/servicios/http'
import { z } from 'zod'

export const POST = (req: Request) =>
  manejar(async () => {
    const d = z.object({ lineas }).parse(await req.json())
    return cotizarCarrito((await contenedor()).almacen, d.lineas)
  })
