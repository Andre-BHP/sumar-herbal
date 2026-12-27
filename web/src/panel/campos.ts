/** Lo que se escribe en los campos y los cupones. Aparte de formato.ts para que Hoy y Pedidos no lo bajen. */
import { fecha, pesos } from './formato'
import type { Cupon } from './tipos'

/** «1,250.50» escrito como sea a número; null si no es una cifra válida. */
export function cifra(t: string, entera = false): number | null {
  const l = t.replace(/[$,\s]/g, '')
  if (!(entera ? /^\d{1,6}$/ : /^\d{1,6}(\.\d{1,2})?$/).test(l)) return null
  return Number(l)
}

/** Pesos de la tienda para un campo: «1250», «1250.50». */
export const enCampo = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2))

/** Palabras que prometen curar. Es un consejo al escribir, no un bloqueo. */
export const PROMETE = /(^|[^a-záéíóúñ])(cura[nr]?|curativ[oa]s?|sana[nr]?|elimina[nr]?|combate[nr]?|previene[n]?|tratamiento|remedio|alivia[nr]?)(?![a-záéíóúñ])/i

/** Qué da un cupón, en una frase. */
export function queDa(c: Pick<Cupon, 'tipo' | 'valor' | 'minimo' | 'usosPorCliente'>): string {
  const que = c.tipo === 'envio_gratis' ? 'El envío sale gratis' : `Descuenta ${c.tipo === 'porcentaje' ? `${c.valor} %` : pesos(c.valor * 100)}`
  return `${que}${c.minimo ? ` en compras desde ${pesos(c.minimo * 100)}` : ' en cualquier compra'}${c.usosPorCliente ? `, ${c.usosPorCliente === 1 ? 'una vez' : `${c.usosPorCliente} veces`} por cliente` : ''}.`
}

/** Si un cupón sirve ahora y por qué. */
export function comoVa(c: Cupon, ahora: string): { sirve: boolean; texto: string } {
  const corta = (i: string) => fecha(i).split(',')[0]
  if (!c.activo) return { sirve: false, texto: 'Apagado' }
  if (c.usosMaximos && c.usos >= c.usosMaximos) return { sirve: false, texto: 'Ya se usó todas las veces' }
  if (c.hasta && c.hasta < ahora) return { sirve: false, texto: `Terminó el ${corta(c.hasta)}` }
  if (c.desde && c.desde > ahora) return { sirve: false, texto: `Empieza el ${corta(c.desde)}` }
  return { sirve: true, texto: c.hasta ? `Hasta el ${corta(c.hasta)}` : 'Sin fecha final' }
}
