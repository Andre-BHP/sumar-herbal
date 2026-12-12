import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'
import { docAOrden } from '@/servicios/almacen-payload'
import { manejar } from '@/servicios/http'
import { vistaPedido } from '@/servicios/vistas'

export const GET = () =>
  manejar(async () => {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: await headers() })
    if (!user) return Response.json({ detail: 'Inicia sesión para continuar' }, { status: 401 })
    const r = await payload.find({ collection: 'pedidos', where: { usuario: { equals: user.id } }, sort: '-createdAt', limit: 50, overrideAccess: true, depth: 0 })
    return r.docs.map((d) => vistaPedido(docAOrden(d as never)))
  })
