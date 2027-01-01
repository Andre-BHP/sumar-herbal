/** Cuánto lleva esperando un pedido: el pigmento se carga y se alarga con las horas, y siempre lo dice con palabras. */
import type { CSSProperties } from 'react'
import { hace, tarde } from '../formato'

/** De 0 (acaba de pagar) a 1 (tres días o más). */
export const carga = (iso: string, ahora: string) => Math.max(0, Math.min(1, (Date.parse(ahora) - Date.parse(iso)) / 259_200_000))

export const Espera = ({ desde, ahora }: { desde: string; ahora: string }) => (
  <time className={tarde(desde, ahora) ? 'espera larga' : 'espera'} dateTime={desde} style={{ '--e': carga(desde, ahora).toFixed(2) } as CSSProperties}>
    Pagado {hace(desde, ahora)}
  </time>
)
