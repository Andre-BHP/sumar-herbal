/**
 * Una hoja impresa: la lámina pintada (muestras/sol2/web.py) y, encima, lo que se lee y se toca, en las mismas medidas.
 * --u es un pixel de la lámina: 1440 de ancho en computadora y 390 en celular. Sin estado: sirve en servidor y cliente.
 */
import type { CSSProperties, ReactNode } from 'react'
import { pub } from '@/tienda/ruta'
import ARTE from './arte.json'

type Tramo = { f: string; x: number; y: number; w: number; h: number; d?: number }
const HOJAS = ARTE as Record<string, { w: number; h: number; t: Tramo[] }>
/** x, y, tamaño de letra (0 si no lleva), ancho y alto, en pixeles de la lámina. null: no sale en esa pantalla. */
export type Lugar = [x: number, y: number, z?: number, w?: number, h?: number] | null

const LADOS = { e: 'd', m: 'm' } as const
export function en(d: Lugar, m: Lugar, mas?: Record<string, string | number>): CSSProperties {
  const v: Record<string, string | number> = { ...mas }
  for (const [k, l] of [['d', d], ['m', m]] as const) {
    if (!l) { v[`--${k}v`] = 'none'; continue }
    v[`--${k}x`] = l[0]; v[`--${k}y`] = l[1]
    if (l[2]) v[`--${k}z`] = l[2]
    if (l[3]) v[`--${k}w`] = `calc(${l[3]} * var(--u))`
    if (l[4]) v[`--${k}h`] = `calc(${l[4]} * var(--u))`
  }
  return v as CSSProperties
}

/** La lámina de una página, en tramos: el primero llega con la página y los demás al acercarse. `frente`: lo que cruza por delante de las letras. */
export function Arte({ hoja, frente = false }: { hoja: string; frente?: boolean }) {
  return (['e', 'm'] as const).flatMap((k) =>
    (HOJAS[`${hoja}_${k}`]?.t ?? []).filter((t) => !!t.d === frente).map((t) => {
      const u = (s: string) => `url("${pub(`/img/sol2/${t.f}${s}.webp`)}")`
      return (
        <i key={t.f} aria-hidden="true" className={`tramo solo-${LADOS[k]}${t.y > 200 ? ' lejos' : ''}`} style={{ '--x': t.x, '--y': t.y, '--w': t.w, '--h': t.h } as CSSProperties}>
          <i style={{ '--a': u(''), '--o': u('-o') } as CSSProperties} />
        </i>
      )
    }),
  )
}

/**
 * Pide la lámina de arriba junto con la página, solo la del ancho y el tema que se van a ver. La primera vez en la visita la
 * hoja termina de revelarse al llegar (data-revela espera; al quitarse, 650 ms). Si no llega, a los 2.5 s se muestra igual.
 */
const pide = (hoja: string) =>
  `(function(){var e=matchMedia("(min-width:56.25rem)").matches,o=document.documentElement.classList.contains("oscuro")?"-o":"",l=${JSON.stringify(Object.fromEntries((['e', 'm'] as const).map((k) => [k, (HOJAS[`${hoja}_${k}`]?.t ?? []).filter((t) => t.y < 500).map((t) => pub(`/img/sol2/${t.f}`))])))};var h=document.documentElement,n=0,s=function(){n&&--n||h.removeAttribute("data-revela")};try{if(!sessionStorage.getItem("sumar-"+"${hoja}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){sessionStorage.setItem("sumar-"+"${hoja}",1);h.setAttribute("data-revela","");setTimeout(function(){n=0;s()},2500)}}catch(x){}n=l[e?"e":"m"].length;l[e?"e":"m"].forEach(function(f){var k=document.createElement("link");k.rel="preload";k.as="image";k.href=f+o+".webp";k.fetchPriority="high";k.onload=k.onerror=s;document.head.appendChild(k)})})()`

/** Alto de la lámina en cada pantalla. */
export const altos = (hoja: string) => ({ '--alto-d': HOJAS[`${hoja}_e`]?.h ?? 900, '--alto-m': HOJAS[`${hoja}_m`]?.h ?? 844 }) as CSSProperties

export function Escena({ hoja, className = '', children, ...resto }: { hoja: string; className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`escena ${className}`} {...resto}>
      <script dangerouslySetInnerHTML={{ __html: pide(hoja) }} />
      <div className="hoja" style={altos(hoja)}>
        <Arte hoja={hoja} />
        {children}
        <Arte hoja={hoja} frente />
      </div>
    </div>
  )
}
