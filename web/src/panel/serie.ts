/** Ventas para la gráfica: qué barras lleva cada periodo y hasta dónde llega el eje. Puro. */
import type { Dia } from './tipos'

export const PERIODOS = [7, 30, 90] as const
export type NumDias = (typeof PERIODOS)[number]
export interface Barra {
  desde: string
  hasta: string
  centavos: number
  pedidos: number
}

/** 7 y 30 días van por día; 90, por semana completa (13 barras), que es lo que se alcanza a leer. */
export function barras(dias: Dia[], periodo: NumDias): Barra[] {
  const paso = periodo === 90 ? 7 : 1
  const l = dias.slice(-(periodo === 90 ? 91 : periodo))
  const r: Barra[] = []
  for (let i = 0; i < l.length; i += paso) {
    const g = l.slice(i, i + paso)
    r.push({ desde: g[0].dia, hasta: g.at(-1)!.dia, centavos: g.reduce((s, d) => s + d.centavos, 0), pedidos: g.reduce((s, d) => s + d.pedidos, 0) })
  }
  return r
}

/** Tope redondo (1, 2, 2.5 o 5 por diez a la n) para que el eje tenga cifras limpias. */
export function tope(maxCentavos: number): number {
  const m = Math.max(maxCentavos / 100, 100)
  const base = 10 ** Math.floor(Math.log10(m))
  return [1, 2, 2.5, 5, 10].map((k) => k * base).find((x) => x >= m)! * 100
}
