import { limite } from '@/servicios/limite'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { crearPedido } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { config as cfg } from '@/servicios/config'
import { esquemaPedido, manejar } from '@/servicios/http'
import { vistaPedido } from '@/servicios/vistas'

export const POST = (req: Request) =>
  manejar(async () => {
    limite(req, 'pedido')
    const d = esquemaPedido.parse(await req.json())
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: await headers() })
    const c = await contenedor()
    const o = await crearPedido(c.almacen, c.reloj, { ...d, usuarioId: user ? Number(user.id) : null }, cfg().minutosApartado)
    return Response.json(vistaPedido(o), { status: 201 })
  })
