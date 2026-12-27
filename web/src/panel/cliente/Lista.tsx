'use client'
/** Pedidos: vistas, búsqueda, selección y páginas. La lista llega pintada del servidor, de 25 en 25. */
import Link from 'next/link'
import { memo, useState, type Dispatch, type SetStateAction } from 'react'
import { numero, pesos, resumenArticulos, telefono } from '../formato'
import { Icono } from '../Icono'
import { Estado, Frascos, Hace, Vacio } from '../piezas'
import type { FilaPedido, PaginaPedidos, Vista } from '../tipos'
import { Herramientas, NoSePudo, Paginas } from './Partes'
import { useLista } from './useLista'
import { useVivo } from './Vivo'
import { pub } from '@/tienda/ruta'

const NOMBRE: Record<Vista, string> = { preparar: 'Por preparar', enviar: 'Por enviar', enviados: 'Enviados', todos: 'Todos' }
const VACIO: Record<Vista, [string, string]> = {
  preparar: ['Nada por preparar', 'Los pedidos recién pagados llegan a esta lista.'],
  enviar: ['Nada por enviar', 'Aquí quedan los pedidos que ya empezaste a preparar, hasta que les pones su guía.'],
  enviados: ['Todavía no hay envíos', 'Cuando marques un pedido como enviado lo encuentras aquí, con su guía.'],
  todos: ['Todavía no hay pedidos', 'El primero que llegue de la tienda aparece aquí.'],
}
/** En estas vistas todos llevan el mismo estado: en celular solo se escribe si acaba de cambiar. */
const UNICO: Partial<Record<Vista, string>> = { preparar: 'pagado', enviar: 'preparando' }
const ruta = (ver: Vista, pagina = 1) => `/panel/pedidos?ver=${ver}${pagina > 1 ? `&pagina=${pagina}` : ''}`

/** Aparte y recordada: escribir en la búsqueda no vuelve a pintar los 25 pedidos con cada letra. */
const Tabla = memo(function Tabla({ filas, vista, ahora, elegidos, elegir }: { filas: FilaPedido[]; vista: Vista; ahora: string; elegidos: number[]; elegir: Dispatch<SetStateAction<number[]>> }) {
  const { ver } = useVivo()
  const sel = filas.filter((f) => elegidos.includes(f.id)).length
  return (
    <table className="tabla" role="table">
      <caption className="oculto">Pedidos: {NOMBRE[vista]}</caption>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" className="c-sel">
            <input
              type="checkbox"
              aria-label="Elegir todos los de esta página"
              checked={sel === filas.length}
              ref={(n) => {
                if (n) n.indeterminate = sel > 0 && sel < filas.length
              }}
              onChange={(e) => elegir(e.target.checked ? filas.map((f) => f.id) : [])}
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
          <tr role="row" key={f.id} data-igual={ver(f) === UNICO[vista] || undefined} aria-selected={elegidos.includes(f.id) || undefined}>
            <td role="cell" className="c-sel">
              <label>
                <input type="checkbox" checked={elegidos.includes(f.id)} onChange={() => elegir((l) => (l.includes(f.id) ? l.filter((x) => x !== f.id) : [...l, f.id]))} />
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
  )
})

export function Lista({ d: servidor, ahora }: { d: PaginaPedidos; ahora: string }) {
  const { cambiar, ver } = useVivo()
  const l = useLista<Vista, PaginaPedidos>({ d: servidor, filtro: servidor.vista, api: '/api/panel/pedidos/lista', campo: 'vista', ruta })
  const { d, q } = l
  const [elegidos, setElegidos] = useState<number[]>([])
  const ir = (v: Vista, t?: string, pagina?: number) => {
    setElegidos([])
    l.ir(v, t, pagina)
  }

  const filas = d.filas
  const sel = filas.filter((f) => elegidos.includes(f.id))
  const porPreparar = sel.filter((f) => ver(f) === 'pagado')

  return (
    <div className={sel.length ? 'pedidos con-sel' : 'pedidos'}>
      <Herramientas
        nombre="Vistas de pedidos"
        filtros={(Object.keys(NOMBRE) as Vista[]).map((f) => ({ f, texto: NOMBRE[f], cuenta: d.cuentas[f] }))}
        actual={l.filtro}
        ruta={ruta}
        ir={ir}
        texto={l.texto}
        escribir={(t) => {
          setElegidos([])
          l.escribir(t)
        }}
        busca="Buscar por folio, nombre o teléfono"
        ejemplo="Folio, nombre o teléfono"
      />

      <p className="oculto" role="status">
        {l.espera ? 'Buscando' : `${numero(d.total)} pedidos en ${NOMBRE[d.vista]}`}
      </p>

      <div className="lista-zona" data-espera={l.espera || undefined}>
        {l.mal ? (
          <NoSePudo mal={l.mal} otra={l.reintentar} />
        ) : !filas.length ? (
          q ? (
            <Vacio
              titulo={`Nada con «${q}»`}
              accion={
                d.vista !== 'todos' ? (
                  <button type="button" className="b linea" onClick={() => ir('todos')}>
                    Buscar en todos
                  </button>
                ) : (
                  <button type="button" className="b linea" onClick={() => l.escribir('')}>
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
          <Tabla filas={filas} vista={d.vista} ahora={ahora} elegidos={elegidos} elegir={setElegidos} />
        )}
        {!l.mal && <Paginas {...d} filas={filas.length} ir={(n) => ir(d.vista, undefined, n)} />}
      </div>

      {sel.length > 0 && (
        <div className="seleccion" role="region" aria-label="Pedidos elegidos">
          <p aria-live="polite">
            <b>{sel.length}</b> {sel.length === 1 ? 'elegido' : 'elegidos'}
          </p>
          <a className="b linea" href={pub(`/panel/etiquetas?ids=${sel.map((f) => f.id).join(',')}`)} target="_blank" rel="noopener">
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

export const Anuncia = () => null
