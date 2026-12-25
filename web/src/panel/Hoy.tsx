/** Hoy: qué hay que atender, y después cómo va la tienda. */
import Link from 'next/link'
import { Atender } from './cliente/Atender'
import { Grafica } from './cliente/Grafica'
import { compara, DIA_PASADO, diaLargo, frase, hace, numero, pesos, titular } from './formato'
import { Frasco } from './piezas'
import type { DatosHoy } from './tipos'

const mayuscula = (t: string) => t[0].toUpperCase() + t.slice(1)
const cuantos = (n: number) => `${numero(n)} ${n === 1 ? 'pedido' : 'pedidos'}`

export function Hoy({ d, ahora, habitual }: { d: DatosHoy; ahora: string; habitual: string }) {
  const ventas = [
    { que: 'Hoy', v: d.hoy, contra: DIA_PASADO(ahora) },
    { que: 'Últimos 7 días', v: d.semana, contra: 'los 7 anteriores' },
    { que: 'Este mes', v: d.mes, contra: 'el mes pasado a esta fecha' },
  ]
  return (
    <div className="hoy">
      <header className="cabeza">
        <h1>{titular(d.porPreparar.total, d.porEnviar.total)}</h1>
        <p>{mayuscula(diaLargo(ahora))}</p>
      </header>
      <div className="atender">
        <Atender preparar={d.porPreparar} enviar={d.porEnviar} ahora={ahora} habitual={habitual} />
      </div>
      <div className="lado-hoy">
        <section aria-labelledby="t-van">
          <h2 id="t-van">Cómo va la tienda</h2>
          <dl className="van">
            {ventas.map(({ que, v, contra }) => (
              <div key={que}>
                <dt>{que}</dt>
                <dd>
                  <strong>{pesos(v.centavos)}</strong>
                  <span>{cuantos(v.pedidos)}</span>
                </dd>
                <dd className="contra">{compara(v.centavos, v.anterior, contra)}</dd>
              </div>
            ))}
          </dl>
        </section>
        {d.bajas.length > 0 && (
          <section aria-labelledby="t-bajas">
            <h2 id="t-bajas">Se están acabando</h2>
            <ul className="chicos">
              {d.bajas.map((b) => (
                <li key={b.id}>
                  <Frasco a={b} />
                  <Link href={`/panel/productos/${b.id}`}>{b.nombre}</Link>
                  <span className={b.stock ? 'quedan' : 'quedan cero'}>{b.stock === 0 ? 'Agotado' : b.stock === 1 ? 'Queda 1' : `Quedan ${b.stock}`}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <Grafica dias={d.dias} />
      <div className="pie-hoy">
        {d.vendidos.length > 0 && (
          <section aria-labelledby="t-vendidos">
            <h2 id="t-vendidos">Lo más vendido en 30 días</h2>
            <ol className="chicos">
              {d.vendidos.map((b) => (
                <li key={b.id}>
                  <Frasco a={b} />
                  <span>{b.nombre}</span>
                  <span className="quedan">{b.piezas === 1 ? '1 pieza' : `${numero(b.piezas)} piezas`}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
        {!!d.movimientos?.length && (
          <section aria-labelledby="t-mov">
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
    </div>
  )
}
