'use client'
/** Hoy de almacén: se lee de pie y a un metro. Primero qué juntar, sumado de todos los pedidos; luego cada caja y su etiqueta. */
import Link from 'next/link'
import { useState, type CSSProperties } from 'react'
import { numero } from '../formato'
import { Icono } from '../Icono'
import { Frasco, Vacio } from '../piezas'
import { colorDe, slugDe } from '@/sol/HojaPedido'
import type { Articulo, DatosHoy, FilaPedido } from '../tipos'
import { pub } from '@/tienda/ruta'
import { Enviar } from './Enviar'
import { Espera } from './Espera'
import { useVivo } from './Vivo'

const tinta = (nombre: string) => {
  const [t, ts] = colorDe([{ slug: slugDe(nombre) }])
  return { '--t': t, '--ts': ts } as CSSProperties
}

function Caja({ p, ahora, habitual }: { p: FilaPedido; ahora: string; habitual: string }) {
  const { cambiar, ver } = useVivo()
  const [abierto, setAbierto] = useState(false)
  const enviar = ver(p) === 'preparando'
  return (
    <li className="caja-pedido">
      <h3>
        <Link href={`/panel/pedidos/${p.id}`}>{p.cliente}</Link>
      </h3>
      <ul>
        {p.articulos.map((a) => (
          <li key={a.id}>
            <b>{a.cantidad}</b> {a.nombre}
          </li>
        ))}
      </ul>
      <Espera desde={p.desde} ahora={ahora} />
      <div className="botones">
        {enviar ? (
          <>
            <a className="b linea" href={pub(`/panel/etiquetas?ids=${p.id}`)} target="_blank" rel="noopener">
              <Icono n="etiqueta" /> Etiqueta<span className="oculto"> de {p.folio}</span>
            </a>
            <button type="button" className="b principal" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
              {abierto ? 'Cerrar' : 'Poner guía'}
              <span className="oculto"> de {p.folio}</span>
            </button>
          </>
        ) : (
          <button type="button" className="b principal" onClick={() => cambiar([p], 'preparando')}>
            Empezar a preparar
            <span className="oculto"> {p.folio}</span>
          </button>
        )}
      </div>
      {enviar && abierto && <Enviar p={p} habitual={habitual} enfoca />}
    </li>
  )
}

export function Surtido({ d, ahora, habitual }: { d: DatosHoy; ahora: string; habitual: string }) {
  const { ver } = useVivo()
  const todas = [...d.porPreparar.filas, ...d.porEnviar.filas]
  const empacar = todas.filter((x) => ver(x) === 'pagado'), enviar = todas.filter((x) => ver(x) === 'preparando')
  const de = [...empacar, ...enviar], total = d.porPreparar.total + d.porEnviar.total - (todas.length - de.length)
  const suma = new Map<number, Articulo & { pedidos: number }>()
  for (const p of de) for (const a of p.articulos) { const x = suma.get(a.id); suma.set(a.id, { ...a, cantidad: a.cantidad + (x?.cantidad ?? 0), pedidos: 1 + (x?.pedidos ?? 0) }) }
  if (!de.length) return <Vacio titulo="Nada que surtir">En cuanto alguien pague, aquí sale qué frascos juntar.</Vacio>
  return (
    <>
      <section aria-labelledby="t-junta">
        <h2 id="t-junta">
          Junta esto para {total > de.length ? `los primeros ${numero(de.length)} de ${numero(total)} pedidos` : total === 1 ? '1 pedido' : `${numero(total)} pedidos`}
        </h2>
        <ul className="junta">
          {[...suma.values()].sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre, 'es')).map((a) => (
            <li key={a.id} style={tinta(a.nombre)}>
              <b>{numero(a.cantidad)}</b>
              <Frasco a={a} w={128} />
              <span>
                {a.nombre}
                <small>{a.pedidos === 1 ? 'para 1 pedido' : `para ${a.pedidos} pedidos`}</small>
              </span>
            </li>
          ))}
        </ul>
      </section>
      {empacar.length > 0 && (
        <section aria-labelledby="t-empaca">
          <h2 id="t-empaca">Por empacar</h2>
          <ul className="cajas">{empacar.map((p) => <Caja key={p.id} p={p} ahora={ahora} habitual={habitual} />)}</ul>
        </section>
      )}
      {enviar.length > 0 && (
        <section aria-labelledby="t-salen">
          <h2 id="t-salen">Listos para salir</h2>
          <a className="b principal grande" href={pub(`/panel/etiquetas?ids=${enviar.map((p) => p.id).join(',')}`)} target="_blank" rel="noopener">
            <Icono n="etiqueta" /> {enviar.length === 1 ? 'Imprimir la etiqueta' : `Imprimir las ${enviar.length} etiquetas`}
          </a>
          <ul className="cajas">{enviar.map((p) => <Caja key={p.id} p={p} ahora={ahora} habitual={habitual} />)}</ul>
        </section>
      )}
    </>
  )
}
