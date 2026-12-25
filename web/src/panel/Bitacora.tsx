/** La bitácora leída como frases, por día, con lo de antes y lo de ahora al abrir cada una. Pintada en el servidor. */
import Link from 'next/link'
import { detalles, diaLargo, frase, horaDe } from './formato'
import { Icono } from './Icono'
import { Vacio } from './piezas'
import type { Movimiento, PaginaBitacora } from './tipos'
import { pub } from '@/tienda/ruta'

export const SECCIONES: [string, string][] = [
  ['pedidos', 'Pedidos'],
  ['productos', 'Productos'],
  ['cupones', 'Cupones'],
  ['envío', 'Envíos'],
  ['usuarios', 'Equipo y accesos'],
]
const ruta = (d: PaginaBitacora, pagina: number) => {
  const s = new URLSearchParams()
  if (d.quien) s.set('quien', String(d.quien))
  if (d.de) s.set('de', d.de)
  if (pagina > 1) s.set('pagina', String(pagina))
  return `/panel/bitacora${s.size ? `?${s}` : ''}`
}
const adonde = (m: Movimiento) => (!m.documento || m.accion === 'borrar' ? null : m.coleccion === 'pedidos' ? `/panel/pedidos/${m.documento}` : m.coleccion === 'productos' ? `/panel/productos/${m.documento}` : null)

export function Bitacora({ d }: { d: PaginaBitacora }) {
  const dias = new Map<string, Movimiento[]>()
  for (const m of d.filas) {
    const k = diaLargo(m.fecha)
    dias.set(k, [...(dias.get(k) ?? []), m])
  }
  return (
    <>
      <form className="filtros-bitacora" action={pub('/panel/bitacora')}>
        <label className="campo">
          <span>Quién</span>
          <select name="quien" defaultValue={d.quien ?? ''}>
            <option value="">Todas las personas</option>
            {d.personas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span>Qué</span>
          <select name="de" defaultValue={d.de ?? ''}>
            <option value="">Todo</option>
            {SECCIONES.map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="b linea">
          Filtrar
        </button>
      </form>
      {!d.filas.length ? (
        <Vacio titulo="Nada con esos filtros" accion={<Link className="b linea" href="/panel/bitacora">Ver todo</Link>}>
          Cada cambio que hace el equipo queda anotado aquí con su nombre y su hora.
        </Vacio>
      ) : (
        [...dias].map(([dia, l]) => (
          <section key={dia} className="dia" aria-label={dia}>
            <h2>{dia}</h2>
            <ul>
              {l.map((m) => {
                const a = adonde(m)
                const det = detalles(m)
                const texto = (
                  <>
                    <b>{m.quien}</b> {frase(m)}
                  </>
                )
                return (
                  <li key={m.id}>
                    <time dateTime={m.fecha}>{horaDe(m.fecha)}</time>
                    {det.length ? (
                      <details>
                        <summary>{texto}</summary>
                        <dl>
                          {det.map(([campo, antes, ahora]) => (
                            <div key={campo}>
                              <dt>{campo}</dt>
                              <dd>
                                {antes && (
                                  <>
                                    <s>
                                      <span className="oculto">Antes: </span>
                                      {antes}
                                    </s>{' '}
                                  </>
                                )}
                                <span>
                                  <span className="oculto">Ahora: </span>
                                  {ahora}
                                </span>
                              </dd>
                            </div>
                          ))}
                        </dl>
                        {a && <Link href={a}>{m.coleccion === 'pedidos' ? 'Ver el pedido' : 'Ver el producto'}</Link>}
                      </details>
                    ) : (
                      <p>{a ? <Link href={a}>{texto}</Link> : texto}</p>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
      {d.paginas > 1 && (
        <nav className="paginas" aria-label="Páginas">
          {d.pagina > 1 ? (
            <Link className="b linea" href={ruta(d, d.pagina - 1)}>
              <Icono n="atras" /> Más recientes
            </Link>
          ) : (
            <span />
          )}
          <span>
            Página {d.pagina} de {d.paginas}
          </span>
          {d.pagina < d.paginas ? (
            <Link className="b linea" href={ruta(d, d.pagina + 1)}>
              Más antiguos <Icono n="adelante" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  )
}
