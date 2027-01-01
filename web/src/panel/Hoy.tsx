/** Hoy, distinto para cada rol: administración ve qué atender y cómo va contra ayer; ventas, conversaciones; almacén, qué surtir. */
import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { Rol } from '../payload/permisos'
import { Atender } from './cliente/Atender'
import { Grafica } from './cliente/Grafica'
import { Surtido } from './cliente/Surtido'
import { Turnos } from './cliente/Turnos'
import { compara, diaLargo, frase, hace, numero, pesos, titular } from './formato'
import { Frasco } from './piezas'
import type { DatosHoy } from './tipos'

const mayuscula = (t: string) => t[0].toUpperCase() + t.slice(1)
const cuantos = (n: number) => `${numero(n)} ${n === 1 ? 'pedido' : 'pedidos'}`
const AYER = 'ayer a esta hora'

function ContraAyer({ v }: { v: DatosHoy['hoy'] }) {
  const max = Math.max(v.centavos, v.anterior, 1)
  return (
    <section className="contra-ayer" aria-labelledby="t-ayer">
      <h2 id="t-ayer" className="oculto">
        Ventas de hoy
      </h2>
      <dl className="tiras">
        {[['Hoy', v.centavos] as const, ['Ayer a esta hora', v.anterior] as const].map(([que, c]) => (
          <div key={que} style={{ '--v': c / max } as CSSProperties}>
            <dt>{que}</dt>
            <dd>
              {pesos(c)}
              <i aria-hidden="true" />
            </dd>
          </div>
        ))}
      </dl>
      <p className="frase">
        {cuantos(v.pedidos)}. {compara(v.centavos, v.anterior, AYER)}.
      </p>
    </section>
  )
}

const Periodos = ({ d }: { d: DatosHoy }) => (
  <p className="periodos">
    <span>
      <b>{pesos(d.semana.centavos)}</b> en 7 días. {compara(d.semana.centavos, d.semana.anterior, 'los 7 anteriores')}.
    </span>
    <span>
      <b>{pesos(d.mes.centavos)}</b> este mes. {compara(d.mes.centavos, d.mes.anterior, 'el mes pasado a esta fecha')}.
    </span>
  </p>
)

const Bajas = ({ l }: { l: DatosHoy['bajas'] }) =>
  l.length > 0 && (
    <section className="bajas" aria-labelledby="t-bajas">
      <h2 id="t-bajas">Se están acabando</h2>
      <ul>
        {l.map((b) => (
          <li key={b.id} style={{ '--n': Math.min(1, b.stock / (b.minimo * 2 || 1)) } as CSSProperties}>
            <Frasco a={b} w={64} />
            <Link href={`/panel/productos/${b.id}`}>{b.nombre}</Link>
            <span className={b.stock ? 'quedan' : 'quedan cero'}>{b.stock === 0 ? 'Agotado' : b.stock === 1 ? 'Queda 1' : `Quedan ${b.stock}`}</span>
          </li>
        ))}
      </ul>
    </section>
  )

export function Hoy({ d, ahora, habitual, rol }: { d: DatosHoy; ahora: string; habitual: string; rol: Rol }) {
  const esperan = d.porPreparar.total + d.porEnviar.total
  const cabeza = (
    <header className="cabeza">
      <h1>{rol !== 'ventas' ? titular(d.porPreparar.total, d.porEnviar.total) : !esperan ? 'Todo está al día' : esperan === 1 ? '1 pedido espera su siguiente paso' : `${numero(esperan)} pedidos esperan su siguiente paso`}</h1>
      <p>{mayuscula(diaLargo(ahora))}</p>
    </header>
  )
  if (rol === 'almacen')
    return (
      <div className="hoy de-almacen">
        {cabeza}
        <Surtido d={d} ahora={ahora} habitual={habitual} />
        <Bajas l={d.bajas} />
      </div>
    )
  if (rol === 'ventas')
    return (
      <div className="hoy de-ventas">
        {cabeza}
        <Turnos d={d} ahora={ahora} habitual={habitual} />
        <ContraAyer v={d.hoy} />
        <Periodos d={d} />
      </div>
    )
  return (
    <div className="hoy de-admin">
      {cabeza}
      <ContraAyer v={d.hoy} />
      <div className="atender">
        <Atender preparar={d.porPreparar} enviar={d.porEnviar} ahora={ahora} habitual={habitual} />
      </div>
      <Bajas l={d.bajas} />
      <Grafica dias={d.dias} />
      <Periodos d={d} />
      {d.vendidos.length > 0 && (
        <section className="mas-vendido" aria-labelledby="t-vendidos">
          <h2 id="t-vendidos">Lo más vendido en 30 días</h2>
          <ol>
            {d.vendidos.map((b) => (
              <li key={b.id}>
                <Frasco a={b} w={128} />
                <span>{b.nombre}</span>
                <span className="quedan">{b.piezas === 1 ? '1 pieza' : `${numero(b.piezas)} piezas`}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
      {!!d.movimientos?.length && (
        <section className="ultimo" aria-labelledby="t-mov">
          <h2 id="t-mov">Lo último que se hizo</h2>
          <ul className="movimientos">
            {d.movimientos.map((m) => (
              <li key={m.id}>
                <span>
                  <b>{m.quien}</b> {frase(m)}
                </span>
                <time dateTime={m.fecha}>{hace(m.fecha, ahora)}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
