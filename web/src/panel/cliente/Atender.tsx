'use client'
/** La lista de lo que hay que atender en Hoy: el pedido que sigue, los demás por preparar y los que ya se pueden enviar. */
import Link from 'next/link'
import { useState } from 'react'
import { hace, numero, pesos, resumenArticulos, tarde } from '../formato'
import { Frascos, mini, pared, Vacio } from '../piezas'
import type { FilaPedido } from '../tipos'
import { Enviar } from './Enviar'
import { useVivo } from './Vivo'

const Espera = ({ p, ahora }: { p: FilaPedido; ahora: string }) => (
  <time className={tarde(p.desde, ahora) ? 'espera larga' : 'espera'} dateTime={p.desde}>
    Pagado {hace(p.desde, ahora)}
  </time>
)

function Siguiente({ p, ahora }: { p: FilaPedido; ahora: string }) {
  const { cambiar } = useVivo()
  const muestra = p.articulos.slice(0, 4)
  return (
    <article className="siguiente" key={p.id}>
      <div className={`vitrina ${pared(p.articulos[0]?.linea ?? '')} v${muestra.length}`} aria-hidden="true">
        {muestra.map((a) => a.foto && <img key={a.id} src={mini(a.foto, 256)} alt="" width={128} height={160} fetchPriority="high" />)}
      </div>
      <div className="siguiente-datos">
        <h2>
          <Link href={`/panel/pedidos/${p.id}`}>{p.cliente}</Link>
        </h2>
        <p className="destino">
          {p.ciudad}, {p.estadoEnvio}
        </p>
        <ul className="lleva">
          {p.articulos.slice(0, 5).map((a) => (
            <li key={a.id}>
              <b>{a.cantidad}</b> {a.nombre}
            </li>
          ))}
          {p.articulos.length > 5 && <li>y {p.articulos.length - 5} productos más</li>}
        </ul>
        <p className="pieza-datos">
          <span className="monto">{pesos(p.totalCentavos)}</span>
          <Espera p={p} ahora={ahora} />
          <span className="folio">{p.folio}</span>
        </p>
        <div className="botones">
          <button type="button" className="b principal" onClick={() => cambiar([p], 'preparando')}>
            Empezar a preparar
          </button>
          <Link className="b linea" href={`/panel/pedidos/${p.id}`}>
            Ver pedido
          </Link>
        </div>
      </div>
    </article>
  )
}

function Renglon({ p, ahora, habitual }: { p: FilaPedido; ahora: string; habitual: string }) {
  const { cambiar, ver } = useVivo()
  const [abierto, setAbierto] = useState(false)
  const enviar = ver(p) === 'preparando'
  return (
    <li className="renglon">
      <Frascos de={p.articulos} />
      <div className="renglon-datos">
        <Link href={`/panel/pedidos/${p.id}`}>{p.cliente}</Link>
        <span className="lleva-corto">{resumenArticulos(p.articulos)}</span>
        <span className="destino">
          {p.ciudad}, {p.estadoEnvio}
        </span>
      </div>
      <span className="monto">{pesos(p.totalCentavos)}</span>
      <Espera p={p} ahora={ahora} />
      {enviar ? (
        <button type="button" className="b linea" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
          {abierto ? 'Cerrar' : 'Poner guía'}
          <span className="oculto"> de {p.folio}</span>
        </button>
      ) : (
        <button type="button" className="b linea" onClick={() => cambiar([p], 'preparando')}>
          Preparar
          <span className="oculto"> {p.folio}</span>
        </button>
      )}
      {enviar && abierto && <Enviar p={p} habitual={habitual} enfoca />}
    </li>
  )
}

export function Atender({ preparar, enviar, ahora, habitual }: { preparar: { total: number; filas: FilaPedido[] }; enviar: { total: number; filas: FilaPedido[] }; ahora: string; habitual: string }) {
  const { ver } = useVivo()
  const todas = [...preparar.filas, ...enviar.filas]
  const p = todas.filter((x) => ver(x) === 'pagado')
  const e = todas.filter((x) => ver(x) === 'preparando')
  const movidosP = preparar.filas.length - p.length
  const totalP = preparar.total - movidosP
  const salieron = enviar.filas.filter((x) => ver(x) !== 'preparando').length
  const totalE = enviar.total - salieron + (e.length - (enviar.filas.length - salieron))
  if (!totalP && !totalE)
    return (
      <Vacio titulo="No hay pedidos esperando">
        En cuanto alguien pague, su pedido aparece aquí con lo que lleva y a dónde va.
      </Vacio>
    )
  const [sigue, ...demas] = p
  return (
    <>
      {sigue && <Siguiente p={sigue} ahora={ahora} />}
      {demas.length > 0 && (
        <section className="cola" aria-labelledby="t-preparar">
          <h2 id="t-preparar">Después de este</h2>
          <ul>
            {demas.map((x) => (
              <Renglon key={x.id} p={x} ahora={ahora} habitual={habitual} />
            ))}
          </ul>
          {(totalP > p.length || demas.length > 3) && (
            <Link className={totalP > p.length ? 'ver-mas' : 'ver-mas solo-cel'} href="/panel/pedidos?ver=preparar">
              Ver los {numero(totalP)} por preparar
            </Link>
          )}
        </section>
      )}
      {e.length > 0 && (
        <section className="cola" aria-labelledby="t-enviar">
          <h2 id="t-enviar">Listos para enviar</h2>
          <ul>
            {e.map((x) => (
              <Renglon key={x.id} p={x} ahora={ahora} habitual={habitual} />
            ))}
          </ul>
          {(totalE > e.length || e.length > 3) && (
            <Link className={totalE > e.length ? 'ver-mas' : 'ver-mas solo-cel'} href="/panel/pedidos?ver=enviar">
              Ver los {numero(totalE)} por enviar
            </Link>
          )}
        </section>
      )}
    </>
  )
}
