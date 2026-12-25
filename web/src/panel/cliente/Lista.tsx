'use client'
/** Pedidos: vistas, búsqueda, selección y páginas. La lista llega pintada del servidor, de 25 en 25. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { numero, pesos, resumenArticulos, telefono } from '../formato'
import { Icono } from '../Icono'
import { Estado, Frascos, Hace, Vacio } from '../piezas'
import type { PaginaPedidos, Vista } from '../tipos'
import { useVivo } from './Vivo'

const NOMBRE: Record<Vista, string> = { preparar: 'Por preparar', enviar: 'Por enviar', enviados: 'Enviados', todos: 'Todos' }
const VACIO: Record<Vista, [string, string]> = {
  preparar: ['Nada por preparar', 'Los pedidos recién pagados llegan a esta lista.'],
  enviar: ['Nada por enviar', 'Aquí quedan los pedidos que ya empezaste a preparar, hasta que les pones su guía.'],
  enviados: ['Todavía no hay envíos', 'Cuando marques un pedido como enviado lo encuentras aquí, con su guía.'],
  todos: ['Todavía no hay pedidos', 'El primero que llegue de la tienda aparece aquí.'],
}
const ruta = (ver: Vista, q: string, pagina = 1) => {
  const s = new URLSearchParams({ ver })
  if (q) s.set('q', q)
  if (pagina > 1) s.set('pagina', String(pagina))
  return `/panel/pedidos?${s}`
}

export function Lista({ d, ahora }: { d: PaginaPedidos; ahora: string }) {
  const router = useRouter()
  const { cambiar, ver } = useVivo()
  const [espera, empieza] = useTransition()
  const [vista, setVista] = useState(d.vista)
  const [texto, setTexto] = useState(d.q)
  const [elegidos, setElegidos] = useState<number[]>([])
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pedido = useRef(d.q)

  const ir = (v: Vista, q: string, pagina = 1, reemplaza = false) => {
    clearTimeout(reloj.current)
    pedido.current = q.trim()
    setVista(v)
    setElegidos([])
    empieza(() => (reemplaza ? router.replace : router.push)(ruta(v, q.trim(), pagina), { scroll: pagina !== 1 || !reemplaza }))
  }
  // Con Atrás y Adelante la pantalla sigue a la dirección, sin pisar lo que se está escribiendo.
  useEffect(() => {
    setVista(d.vista)
    if (d.q !== pedido.current) {
      pedido.current = d.q
      setTexto(d.q)
    }
  }, [d.vista, d.q])
  useEffect(() => () => clearTimeout(reloj.current), [])

  const filas = d.filas
  const sel = filas.filter((f) => elegidos.includes(f.id))
  const porPreparar = sel.filter((f) => ver(f) === 'pagado')
  const marcar = (id: number) => setElegidos((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))
  const desde = (d.pagina - 1) * 25 + 1

  return (
    <div className={sel.length ? 'pedidos con-sel' : 'pedidos'}>
      <div className="herramientas">
        <nav className="vistas" aria-label="Vistas de pedidos">
          {(Object.keys(NOMBRE) as Vista[]).map((v) => (
            <Link
              key={v}
              href={ruta(v, d.q)}
              aria-current={v === vista ? 'page' : undefined}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey) return
                e.preventDefault()
                ir(v, texto)
              }}
            >
              {NOMBRE[v]} <span>{numero(d.cuentas[v])}</span>
            </Link>
          ))}
        </nav>
        <form
          role="search"
          className="busca"
          action="/panel/pedidos"
          onSubmit={(e) => {
            e.preventDefault()
            ir(vista, texto, 1, true)
          }}
        >
          <input type="hidden" name="ver" value={vista} />
          <Icono n="buscar" />
          <input
            type="search"
            name="q"
            value={texto}
            aria-label="Buscar por folio, nombre o teléfono"
            placeholder="Folio, nombre o teléfono"
            autoComplete="off"
            enterKeyHint="search"
            maxLength={80}
            onChange={(e) => {
              const q = e.target.value
              setTexto(q)
              clearTimeout(reloj.current)
              reloj.current = setTimeout(() => q.trim() !== pedido.current && ir(vista, q, 1, true), 280)
            }}
          />
        </form>
      </div>

      <p className="oculto" role="status">
        {espera ? 'Buscando' : `${numero(d.total)} pedidos en ${NOMBRE[d.vista]}`}
      </p>

      <div className="lista-zona" data-espera={espera || undefined}>
        {!filas.length ? (
          d.q ? (
            <Vacio
              titulo={`Nada con «${d.q}»`}
              accion={
                d.vista !== 'todos' ? (
                  <button type="button" className="b linea" onClick={() => ir('todos', texto)}>
                    Buscar en todos
                  </button>
                ) : (
                  <button type="button" className="b linea" onClick={() => { setTexto(''); ir('todos', '') }}>
                    Quitar la búsqueda
                  </button>
                )
              }
            >
              Prueba con el folio completo, solo el apellido o los últimos cuatro números del teléfono.
            </Vacio>
          ) : (
            <Vacio titulo={VACIO[d.vista][0]}>{VACIO[d.vista][1]}</Vacio>
          )
        ) : (
          <table className="tabla" role="table">
            <caption className="oculto">Pedidos: {NOMBRE[d.vista]}</caption>
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" className="c-sel">
                  <input
                    type="checkbox"
                    aria-label="Elegir todos los de esta página"
                    checked={sel.length === filas.length}
                    ref={(n) => {
                      if (n) n.indeterminate = sel.length > 0 && sel.length < filas.length
                    }}
                    onChange={(e) => setElegidos(e.target.checked ? filas.map((f) => f.id) : [])}
                  />
                </th>
                <th role="columnheader">Pedido</th>
                <th role="columnheader">Lleva</th>
                <th role="columnheader">Envío a</th>
                <th role="columnheader">Estado</th>
                <th role="columnheader" className="der">
                  Total
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {filas.map((f) => (
                <tr role="row" key={f.id} aria-selected={elegidos.includes(f.id) || undefined}>
                  <td role="cell" className="c-sel">
                    <label>
                      <input type="checkbox" checked={elegidos.includes(f.id)} onChange={() => marcar(f.id)} />
                      <span className="oculto">Elegir {f.folio}</span>
                    </label>
                  </td>
                  <td role="cell" className="c-pedido">
                    <div>
                      <Frascos de={f.articulos} />
                      <span className="dos">
                        <Link href={`/panel/pedidos/${f.id}`}>{f.cliente}</Link>
                        <span className="folio">{f.folio}</span>
                      </span>
                    </div>
                  </td>
                  <td role="cell" className="c-lleva">
                    {resumenArticulos(f.articulos)}
                  </td>
                  <td role="cell" className="c-destino">
                    <span className="dos">
                      <span>
                        {f.ciudad}, {f.estadoEnvio}
                      </span>
                      <span className="tel">{telefono(f.telefono)}</span>
                    </span>
                  </td>
                  <td role="cell" className="c-estado">
                    <span className="dos">
                      <Estado e={ver(f)} />
                      <Hace iso={f.desde} ahora={ahora} />
                    </span>
                  </td>
                  <td role="cell" className="c-total der">
                    {pesos(f.totalCentavos)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {d.paginas > 1 && (
          <nav className="paginas" aria-label="Páginas">
            <button type="button" className="b linea" disabled={d.pagina === 1} onClick={() => ir(d.vista, d.q, d.pagina - 1)}>
              <Icono n="atras" /> Anteriores
            </button>
            <span>
              {numero(desde)} a {numero(desde + filas.length - 1)} de {numero(d.total)}
            </span>
            <button type="button" className="b linea" disabled={d.pagina === d.paginas} onClick={() => ir(d.vista, d.q, d.pagina + 1)}>
              Siguientes <Icono n="adelante" />
            </button>
          </nav>
        )}
      </div>

      {sel.length > 0 && (
        <div className="seleccion" role="region" aria-label="Pedidos elegidos">
          <p aria-live="polite">
            <b>{sel.length}</b> {sel.length === 1 ? 'elegido' : 'elegidos'}
          </p>
          <a className="b linea" href={`/panel/etiquetas?ids=${sel.map((f) => f.id).join(',')}`} target="_blank" rel="noopener">
            <Icono n="etiqueta" /> Imprimir etiquetas
          </a>
          {porPreparar.length > 0 && (
            <button
              type="button"
              className="b principal"
              onClick={() => {
                cambiar(porPreparar, 'preparando')
                setElegidos([])
              }}
            >
              {porPreparar.length === sel.length ? 'Empezar a preparar' : `Empezar a preparar ${porPreparar.length}`}
            </button>
          )}
          <button type="button" className="b texto" onClick={() => setElegidos([])}>
            Quitar selección
          </button>
        </div>
      )}
    </div>
  )
}
