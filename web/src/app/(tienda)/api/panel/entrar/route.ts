import config from '@payload-config'
import { NextResponse } from 'next/server'
import { createLocalReq, generatePayloadCookie, getPayload } from 'payload'
import { z } from 'zod'
import { destino } from '@/panel/destino'
import { NO_ENTRA as NO } from '@/panel/formato'
import { mismoSitio } from '@/panel/http'
import { esPersonal } from '@/payload/permisos'
import { manejar } from '@/servicios/http'
import { limite } from '@/servicios/limite'

const esquema = z.object({ email: z.string().trim().max(200), clave: z.string().max(200) })
/** Todo intento fallido tarda lo mismo, exista o no el correo. */
const PISO = 700

/** El formulario sin JavaScript manda campos y espera una pantalla; con JavaScript manda y espera JSON. */
export async function POST(req: Request) {
  if (!req.headers.get('content-type')?.includes('form')) return entrar(req, () => req.json())
  const f = await req.formData().catch(() => new FormData())
  const ir = destino(String(f.get('ir') ?? ''))
  const r = await entrar(req, async () => ({ email: f.get('email'), clave: f.get('clave') }))
  const a = r.ok ? ir : `/panel/entrar?${new URLSearchParams({ ir, no: r.status === 429 ? '429' : '1' })}`
  const res = new NextResponse(null, { status: 303, headers: { Location: a } })
  for (const c of r.headers.getSetCookie()) res.headers.append('Set-Cookie', c)
  return res
}

const entrar = (req: Request, leer: () => Promise<unknown>) =>
  manejar(async () => {
    if (!mismoSitio(req)) return NextResponse.json({ detail: 'La petición no viene de esta página' }, { status: 403 })
    limite(req, 'entrar')
    const { email, clave } = esquema.parse(await leer().catch(() => null))
    const t0 = performance.now()
    const payload = await getPayload({ config })
    try {
      const pr = await createLocalReq({}, payload)
      ;(pr as { headers: Headers }).headers = req.headers
      const r = await payload.login({ collection: 'usuarios', data: { email: email.toLowerCase(), password: clave }, req: pr, depth: 0 })
      if (!esPersonal((r.user as { rol?: string }).rol)) {
        return NextResponse.json({ detail: 'Esa cuenta es de clientes. Para ver tus pedidos entra a «Mi cuenta» en la tienda.' }, { status: 403 })
      }
      const { config: c } = payload.collections.usuarios
      const res = NextResponse.json({ ok: true })
      res.headers.append('Set-Cookie', generatePayloadCookie({ collectionAuthConfig: c.auth, cookiePrefix: payload.config.cookiePrefix, token: r.token! }) as string)
      return res
    } catch (e) {
      const s = (e as { status?: number }).status
      if (s !== 401 && s !== 423 && s !== 400) throw e
      await new Promise((k) => setTimeout(k, Math.max(0, PISO - (performance.now() - t0))))
      return NextResponse.json({ detail: NO }, { status: 401 })
    }
  })
