'use client'
/** Buscador de todo el panel: Ctrl + K, o el botón de la barra. Flechas para moverse, Enter para abrir. */
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { pedir } from '../api'
import { numero } from '../formato'
import { Icono } from '../Icono'
import { Estado, Frasco } from '../piezas'
import type { ResultadosBusqueda } from '../tipos'
import type { Accion } from './Abre'
import { useVivo } from './Vivo'

const NADA: ResultadosBusqueda = { pedidos: [], productos: [], clientes: [] }
const llano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

export function Buscador({ acciones, clientes, vez }: { acciones: Accion[]; clientes: boolean; vez: number }) {
  const { hacer } = useVivo()
  const caja = useRef<HTMLDialogElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [r, setR] = useState(NADA)
  const [de, setDe] = useState('')
  const [mal, setMal] = useState('')
  const turno = useRef(0)

  useEffect(() => {
    if (!caja.current?.open) caja.current?.showModal()
    campo.current?.select()
  }, [vez])

  const t = q.trim()
  useEffect(() => {
    const yo = ++turno.current
    if (t.length < 2) {
      setR(NADA)
      setDe('')
      setMal('')
      return
    }
    const reloj = setTimeout(async () => {
      try {
        const x = await hacer(() => pedir<ResultadosBusqueda>('/api/panel/buscar', { q: t }))
        if (yo !== turno.current) return
        setR(x)
        setDe(t)
        setMal('')
      } catch (e) {
        if (yo === turno.current) setMal((e as Error).message)
      }
    }, 180)
    return () => clearTimeout(reloj)
  }, [t, hacer])

  const palabras = llano(t).split(/\s+/).filter(Boolean)
  const van = acciones.filter((a) => palabras.every((p) => llano(`${a.texto} ${a.dice ?? ''}`).includes(p)))
  const cuantos = r.pedidos.length + r.productos.length + r.clientes.length
  const buscando = t.length > 1 && de !== t && !mal

  const cierra = () => caja.current?.close()
  const enlaces = () => [...caja.current!.querySelectorAll<HTMLAnchorElement>('a')]
  const mueve = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.target === campo.current) {
      e.preventDefault()
      if (!buscando) enlaces()[0]?.click()
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const l = enlaces()
    const k = l.indexOf(document.activeElement as HTMLAnchorElement) + (e.key === 'ArrowDown' ? 1 : -1)
    if (k < 0) campo.current?.focus()
    else l[Math.min(k, l.length - 1)]?.focus()
  }
  return (
    <dialog ref={caja} className="buscador" aria-label="Buscar en el panel" onKeyDown={mueve} onClick={(e) => e.target === caja.current && cierra()}>
      <div className="buscador-dentro">
        <div className="busca">
          <Icono n="buscar" />
          <input ref={campo} type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar en el panel" placeholder={clientes ? 'Pedido, producto, cliente o acción' : 'Pedido, producto o acción'} autoComplete="off" enterKeyHint="go" maxLength={80} />
          <button type="button" className="b texto" onClick={cierra}>
            Cerrar
          </button>
        </div>
        <p className="oculto" role="status">
          {buscando ? 'Buscando' : t.length > 1 ? `${cuantos + van.length} resultados` : ''}
        </p>
        {/* Un clic en cualquier enlace también cierra, aunque lleve a la pantalla donde ya se está. */}
        <div className="hallazgos" data-espera={(buscando && cuantos > 0) || undefined} onClick={(e) => (e.target as Element).closest('a') && cierra()}>
          <Grupo titulo="Pedidos" hay={r.pedidos.length}>
            {r.pedidos.map((p) => (
              <li key={p.id}>
                <Link href={`/panel/pedidos/${p.id}`}>
                  <span className="dos">
                    <b>{p.cliente}</b>
                    <span>{p.folio}</span>
                  </span>
                  <Estado e={p.estado} />
                </Link>
              </li>
            ))}
          </Grupo>
          <Grupo titulo="Productos" hay={r.productos.length}>
            {r.productos.map((p) => (
              <li key={p.id}>
                <Link href={`/panel/productos/${p.id}`}>
                  <Frasco a={p} />
                  <b>{p.nombre}</b>
                  <span className="lado-r">{p.stock ? `${numero(p.stock)} en existencia` : 'Agotado'}</span>
                </Link>
              </li>
            ))}
          </Grupo>
          <Grupo titulo="Clientes" hay={r.clientes.length}>
            {r.clientes.map((c) => (
              <li key={c.clave}>
                <Link href={`/panel/clientes/${c.clave}`}>
                  <b>{c.nombre}</b>
                  <span className="lado-r">{c.pedidos === 1 ? '1 pedido' : `${numero(c.pedidos)} pedidos`}</span>
                </Link>
              </li>
            ))}
          </Grupo>
          <Grupo titulo={t ? 'Acciones' : 'Ir a'} hay={van.length}>
            {van.map((a) => (
              <li key={a.a}>
                {a.a.startsWith('/panel') ? (
                  <Link href={a.a}>
                    <Icono n={a.icono} /> {a.texto}
                  </Link>
                ) : (
                  <a href={a.a}>
                    <Icono n={a.icono} /> {a.texto}
                  </a>
                )}
              </li>
            ))}
          </Grupo>
          {buscando && !cuantos && !van.length && <p className="nota">Buscando «{t}»…</p>}
          {mal ? <p className="nota">{mal === 'No hay conexión' ? 'No hay conexión. Vuelve a escribir cuando regrese.' : mal}</p> : t.length > 1 && !buscando && !cuantos && !van.length && <p className="nota">Nada con «{t}». Prueba con el folio, un apellido o una palabra del producto.</p>}
        </div>
      </div>
    </dialog>
  )
}

function Grupo({ titulo, hay, children }: { titulo: string; hay: number; children: React.ReactNode }) {
  if (!hay) return null
  return (
    <section>
      <h2>{titulo}</h2>
      <ul>{children}</ul>
    </section>
  )
}
