/**
 * Límite de peticiones por IP en memoria (ventana fija). Alcanza para una sola instancia en Railway;
 * con varias instancias habría que moverlo a la base o a Redis (DESPLIEGUE.md).
 */
import { ErrorDominio } from '../comercio/errores'

export class DemasiadasPeticiones extends ErrorDominio {
  override readonly codigo = 429
}

const cubetas = new Map<string, { n: number; hasta: number }>()

/** IP del cliente según el proxy (Railway): X-Real-IP o la última entrada de X-Forwarded-For.
 *  La primera entrada la puede escribir el cliente, así que no se usa. */
export function ipDe(req: Request): string {
  return req.headers.get('x-real-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local'
}

/** Lanza 429 si la IP pasó de `max` peticiones a `clave` en `ventanaMs`. Con `soloRevisar` no cuenta esta. */
export function limitar(req: Request, clave: string, max: number, ventanaMs: number, ahora = Date.now(), soloRevisar = false): void {
  if (process.env.APP_ENTORNO === 'pruebas') return
  const k = `${clave}:${ipDe(req)}`
  const c = cubetas.get(k)
  if (soloRevisar) {
    if (c && c.hasta > ahora && c.n >= max) throw new DemasiadasPeticiones('Demasiados intentos seguidos. Espera un minuto y vuelve a intentar.')
    return
  }
  if (!c || c.hasta <= ahora) {
    cubetas.set(k, { n: 1, hasta: ahora + ventanaMs })
    if (cubetas.size > 10_000) for (const [kk, v] of cubetas) if (v.hasta <= ahora) cubetas.delete(kk)
    return
  }
  c.n++
  if (c.n > max) throw new DemasiadasPeticiones('Demasiados intentos seguidos. Espera un minuto y vuelve a intentar.')
}

export const LIMITES = {
  cotizar: [60, 60_000],
  pedido: [10, 10 * 60_000],
  pago: [20, 10 * 60_000],
  // Solo cuentan las búsquedas fallidas: frena adivinar folios sin cortar la espera del pago.
  rastrearFallido: [10, 10 * 60_000],
  buscar: [60, 60_000],
  entrar: [20, 10 * 60_000],
} as const satisfies Record<string, readonly [number, number]>

export const limite = (req: Request, clave: keyof typeof LIMITES) => limitar(req, clave, LIMITES[clave][0], LIMITES[clave][1])
export const revisarLimite = (req: Request, clave: keyof typeof LIMITES) => limitar(req, clave, LIMITES[clave][0], LIMITES[clave][1], Date.now(), true)
