import { procesarEvento } from '@/comercio/casos'
import { contenedor } from '@/servicios/contenedor'
import { manejar } from '@/servicios/http'

export const POST = (req: Request) =>
  manejar(async () => {
    const cuerpo = await req.text()
    const c = await contenedor()
    const ev = await c.paypal.leerWebhook(Object.fromEntries(req.headers), cuerpo)
    // 200 también cuando no interesa: así PayPal no reintenta; la firma inválida ya quedó en el log.
    if (!ev) return { ok: true }
    return { ok: true, resultado: await procesarEvento(c, 'paypal', ev) }
  })
