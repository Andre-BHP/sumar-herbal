import { procesarEvento } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { manejar } from '@/servicios/http'

export const POST = (req: Request) =>
  manejar(async () => {
    const firma = req.headers.get('stripe-signature')
    if (!firma) return Response.json({ detail: 'Falta la firma' }, { status: 400 })
    const c = await contenedor()
    const ev = await c.stripe.leerWebhook(await req.text(), firma)
    if (!ev) return { ok: true }
    return { ok: true, resultado: await procesarEvento(c, 'stripe', ev) }
  })
