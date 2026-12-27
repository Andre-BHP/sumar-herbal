'use client'
import { useId, useState } from 'react'
import { diaCorto, numero, pesos } from '../formato'
import { barras, PERIODOS, tope, type Barra, type NumDias } from '../serie'
import type { Dia } from '../tipos'

const cuando = (b: Barra) => (b.desde === b.hasta ? diaCorto(b.desde) : `${diaCorto(b.desde, false)} al ${diaCorto(b.hasta, false)}`)
const cuantos = (n: number) => `${numero(n)} ${n === 1 ? 'pedido' : 'pedidos'}`

/** Ventas por día o por semana. El renglón de arriba dice el total; al tocar una barra, dice lo de esa barra. */
export function Grafica({ dias }: { dias: Dia[] }) {
  const [periodo, setPeriodo] = useState<NumDias>(30)
  const [en, setEn] = useState<number | null>(null)
  const id = useId()
  const l = barras(dias, periodo)
  const max = tope(Math.max(...l.map((b) => b.centavos)))
  const total = l.reduce((s, b) => s + b.centavos, 0)
  const pedidos = l.reduce((s, b) => s + b.pedidos, 0)
  const b = en === null ? null : l[en]
  const ir = (k: number) => setEn(Math.max(0, Math.min(l.length - 1, k)))
  const marcas = periodo === 7 ? l.map((_, i) => i) : periodo === 30 ? [0, 7, 14, 21, 29] : [0, 4, 8, 12]
  return (
    <section className="grafica" aria-labelledby={id}>
      <header>
        <h2 id={id}>Ventas</h2>
        <div className="segmentos" role="group" aria-label="Periodo">
          {PERIODOS.map((p) => (
            <button key={p} type="button" aria-pressed={p === periodo} onClick={() => { setPeriodo(p); setEn(null) }}>
              {p} días
            </button>
          ))}
        </div>
      </header>
      <p className="lectura" aria-live="polite">
        <strong>{pesos(b ? b.centavos : total)}</strong>
        <span>{b ? `${cuando(b)}, ${cuantos(b.pedidos)}` : `en ${periodo} días, ${cuantos(pedidos)}`}</span>
      </p>
      <div
        className="lienzo"
        role="slider"
        tabIndex={0}
        aria-label={periodo === 90 ? 'Ventas por semana' : 'Ventas por día'}
        aria-valuemin={1}
        aria-valuemax={l.length}
        aria-valuenow={(en ?? l.length - 1) + 1}
        aria-valuetext={`${cuando(l[en ?? l.length - 1])}: ${pesos(l[en ?? l.length - 1].centavos)}`}
        onKeyDown={(e) => {
          const d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key]
          if (d) ir((en ?? l.length - 1) + (en === null ? 0 : d))
          else if (e.key === 'Home') ir(0)
          else if (e.key === 'End') ir(l.length - 1)
          else if (e.key === 'Escape') setEn(null)
          else return
          e.preventDefault()
        }}
        onBlur={() => setEn(null)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setEn(null)}
      >
        <div className="eje" aria-hidden="true">
          {[1, 0.5, 0].map((k) => (
            <span key={k}>{pesos(max * k)}</span>
          ))}
        </div>
        <div
          className={`barras n${periodo}`}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            ir(Math.floor(((e.clientX - r.left) / r.width) * l.length))
          }}
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            ir(Math.floor(((e.clientX - r.left) / r.width) * l.length))
          }}
        >
          {l.map((x, i) => (
            <i key={x.desde} className={i === en ? 'en' : undefined}>
              <b style={{ height: `${x.centavos ? Math.max(1.5, (x.centavos / max) * 100) : 0}%` }} />
              {marcas.includes(i) && <span aria-hidden="true">{diaCorto(x.desde, periodo === 7)}</span>}
            </i>
          ))}
        </div>
      </div>
      <details className="tabla-ventas">
        <summary>Ver en tabla</summary>
        <div className="desliza" tabIndex={0} role="region" aria-label="Tabla de ventas">
          <table>
            <thead>
              <tr>
                <th scope="col">{periodo === 90 ? 'Semana' : 'Día'}</th>
                <th scope="col">Pedidos</th>
                <th scope="col">Ventas</th>
              </tr>
            </thead>
            <tbody>
              {[...l].reverse().map((x) => (
                <tr key={x.desde}>
                  <th scope="row">{cuando(x)}</th>
                  <td>{numero(x.pedidos)}</td>
                  <td>{pesos(x.centavos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}

export const Anuncia = () => null
