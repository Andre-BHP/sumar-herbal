'use client'
/** Hoy de ventas: cada pedido es una conversación. Lo que pidió la persona, lo que pagó y lo que sigue de este lado. */
import Link from 'next/link'
import { useState } from 'react'
import { enlaceWhats, numero, pesos } from '../formato'
import { Icono } from '../Icono'
import { Impreso } from '../Impreso'
import { Vacio } from '../piezas'
import type { DatosHoy, FilaPedido } from '../tipos'
import { Enviar } from './Enviar'
import { Espera } from './Espera'
import { useVivo } from './Vivo'

const pidio = (p: FilaPedido) => {
  const l = p.articulos.slice(0, 4).map((a) => `${a.cantidad} ${a.nombre}`)
  if (p.articulos.length > 4) l.push(`${p.articulos.length - 4} más`)
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]
}

function Turno({ p, ahora, habitual }: { p: FilaPedido; ahora: string; habitual: string }) {
  const { cambiar, ver } = useVivo()
  const [abierto, setAbierto] = useState(false)
  const enviar = ver(p) === 'preparando', nombre = p.cliente.split(' ')[0]
  return (
    <li className="turno">
      <div className="dijo">
        <Impreso de={p.articulos} max={3} />
        <div>
          <h2>
            <Link href={`/panel/pedidos/${p.id}`}>{p.cliente}</Link>
          </h2>
          <p>Pidió {pidio(p)}.</p>
        </div>
      </div>
      <p className="pago">
        <b>{pesos(p.totalCentavos)}</b>
        <Espera desde={p.desde} ahora={ahora} />
      </p>
      <div className="toca">
        <p>
          {enviar ? 'Sigue enviarlo' : 'Sigue prepararlo'}. Va a {p.ciudad}, {p.estadoEnvio}.
        </p>
        <div className="botones">
          {enviar ? (
            <button type="button" className="b principal" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
              {abierto ? 'Cerrar' : 'Poner guía'}
              <span className="oculto"> de {p.folio}</span>
            </button>
          ) : (
            <button type="button" className="b principal" onClick={() => cambiar([p], 'preparando')}>
              Empezar a preparar
              <span className="oculto"> {p.folio}</span>
            </button>
          )}
          <a className="b linea" href={enlaceWhats(p.telefono, p.cliente, p.folio)} target="_blank" rel="noopener">
            <Icono n="whats" /> Escribirle a {nombre}
          </a>
        </div>
        {enviar && abierto && <Enviar p={p} habitual={habitual} enfoca />}
      </div>
    </li>
  )
}

export function Turnos({ d, ahora, habitual }: { d: DatosHoy; ahora: string; habitual: string }) {
  const { ver } = useVivo()
  const l = [...d.porPreparar.filas, ...d.porEnviar.filas].filter((x) => ['pagado', 'preparando'].includes(ver(x)))
  const faltan = d.porPreparar.total + d.porEnviar.total - d.porPreparar.filas.length - d.porEnviar.filas.length
  if (!l.length)
    return (
      <Vacio titulo="Nadie está esperando">En cuanto alguien pague, su pedido aparece aquí con lo que pidió y lo que sigue.</Vacio>
    )
  return (
    <>
      <ol className="turnos">
        {l.map((p) => (
          <Turno key={p.id} p={p} ahora={ahora} habitual={habitual} />
        ))}
      </ol>
      {faltan > 0 && (
        <Link className="ver-mas" href="/panel/pedidos?ver=preparar">
          Ver {numero(faltan)} más
        </Link>
      )}
    </>
  )
}
