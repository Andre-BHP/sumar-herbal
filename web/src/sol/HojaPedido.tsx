/** La hoja del pedido: una franja de pigmento por producto, con su planta, la huella de cada frasco y el frasco. --rev dice cuánto se ha revelado. */
import type { CSSProperties } from 'react'
import { pub } from '@/tienda/ruta'
import HOJAS from './hojas.json'
import { frasco, LINEAS_SOL, lineaDeSlug } from './vestir'

export interface EnHoja { slug: string; cantidad: number; foto?: string | null }
const GIROS = [-7, 5, -4, 8, -5, 3]
const LISTA = HOJAS as unknown as Record<string, [string, string]>

/** El pedido guarda el nombre, no la dirección: de «Varices / Circulación» sale varices-circulacion. */
export function slugDe(nombre: string): string {
  const t = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return t in LISTA ? t : (Object.keys(LISTA).find((k) => k.startsWith(t)) ?? t)
}

/** El color de donde está la compra: el del primer producto. */
export const colorDe = (lineas: { slug: string }[]): [string, string] => LISTA[lineas[0]?.slug] ?? ['#1f1b29', '#fbf7ee']

export function HojaPedido({ lineas, rev = 1, clase = '' }: { lineas: EnHoja[]; rev?: number; clase?: string }) {
  const n = lineas.length, filas = Math.ceil(n / 4), col = Math.ceil(n / Math.max(filas, 1))
  return (
    <div className={`hoja-pedido ${clase}`} aria-hidden="true" style={{ '--rev': rev, '--col': col, '--n': n } as CSSProperties}>
      {lineas.map((l, i) => {
        const r = frasco(l.slug, l.foto)
        const hoja = l.slug in LISTA ? l.slug : LINEAS_SOL.find((x) => x.id === lineaDeSlug(l.slug)?.id)?.inicial ?? 'aromazen-lavanda-cbd'
        const cuantos = Math.min(l.cantidad, 3)
        return (
          <div key={l.slug} className="franja" data-n={cuantos} style={{ '--c': LISTA[hoja][0], '--hm': `url("${pub(`/img/sol2/h/${hoja}-m.webp`)}")`, '--k': i } as CSSProperties}>
            <i className="tinta" />
            {Array.from({ length: cuantos }, (_, u) => (
              <span key={u} className="pieza-hoja" style={{ '--g': `${GIROS[(i + u) % 6]}deg`, '--u': u } as CSSProperties}>
                {r ? (
                  <>
                    <i style={{ '--fr': `url("${r.src}")`, '--r': `${r.w} / ${r.h}` } as CSSProperties} />
                    <img src={r.src} srcSet={r.srcSet} sizes="(min-width: 56.25rem) 14rem, 7rem" width={r.w} height={r.h} alt="" decoding="async" />
                  </>
                ) : (
                  l.foto && <img className="suelta" src={l.foto} alt="" decoding="async" />
                )}
              </span>
            ))}
          </div>
        )
      })}
    </div>
  )
}

/** Papel que todavía no ve la luz: tres huellas y nada más. */
export function HojaVacia({ clase = '' }: { clase?: string }) {
  return (
    <div className={`hoja-pedido sin-revelar ${clase}`} aria-hidden="true">
      {['microdosis-relax', 'aromazen-lavanda-cbd', 'cannabidiol-full-spectrum-100mg'].map((s, i) => {
        const r = frasco(s)!
        return (
          <div key={s} className="franja" style={{ '--k': i } as CSSProperties}>
            <span className="pieza-hoja" style={{ '--g': `${GIROS[i]}deg`, '--u': 0 } as CSSProperties}>
              <i style={{ '--fr': `url("${r.src}")`, '--r': `${r.w} / ${r.h}` } as CSSProperties} />
            </span>
          </div>
        )
      })}
    </div>
  )
}
