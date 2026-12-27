'use client'
/** Clientes: quién ha comprado, con cuenta o sin ella. */
import Link from 'next/link'
import { numero, pesos, telefono } from '../formato'
import { Hace, Vacio } from '../piezas'
import type { PaginaClientes } from '../tipos'
import { Herramientas, NoSePudo, Paginas } from './Partes'
import { useLista } from './useLista'

type Orden = PaginaClientes['orden']
const ruta = (o: Orden, pagina = 1) => `/panel/clientes?ver=${o}${pagina > 1 ? `&pagina=${pagina}` : ''}`

export function Clientes({ d: servidor, ahora }: { d: PaginaClientes; ahora: string }) {
  const l = useLista<Orden, PaginaClientes>({ d: servidor, filtro: servidor.orden, api: '/api/panel/clientes/lista', campo: 'orden', ruta })
  const { d, q } = l
  return (
    <div className="clientes">
      <Herramientas
        nombre="Orden de los clientes"
        filtros={[
          { f: 'recientes', texto: 'Compra más reciente' },
          { f: 'compran', texto: 'Quienes más compran' },
        ]}
        actual={l.filtro}
        ruta={ruta}
        ir={l.ir}
        texto={l.texto}
        escribir={l.escribir}
        busca="Buscar cliente por nombre, correo o teléfono"
        ejemplo="Nombre, correo o teléfono"
      />
      <p className="oculto" role="status">
        {l.espera ? 'Buscando' : `${numero(d.total)} clientes`}
      </p>
      <div className="lista-zona" data-espera={l.espera || undefined}>
        {l.mal ? (
          <NoSePudo mal={l.mal} otra={l.reintentar} />
        ) : !d.filas.length ? (
          q ? (
            <Vacio titulo={`Nadie con «${q}»`} accion={<button type="button" className="b linea" onClick={() => l.escribir('')}>Quitar la búsqueda</button>}>
              Prueba solo con el apellido o con los últimos cuatro números del teléfono.
            </Vacio>
          ) : (
            <Vacio titulo="Todavía no hay clientes">Quien haga su primer pedido aparece aquí, tenga cuenta o no.</Vacio>
          )
        ) : (
          <table className="tabla tabla-cli" role="table">
            <caption className="oculto">Clientes</caption>
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader">Cliente</th>
                <th role="columnheader">Teléfono</th>
                <th role="columnheader">Última compra</th>
                <th role="columnheader" className="der">Pedidos</th>
                <th role="columnheader" className="der">Total comprado</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {d.filas.map((c) => (
                <tr role="row" key={c.clave}>
                  <td role="cell" className="c-nombre">
                    <span className="dos">
                      <Link href={`/panel/clientes/${c.clave}`}>{c.nombre}</Link>
                      {c.lugar && <span>{c.lugar}</span>}
                    </span>
                  </td>
                  <td role="cell" className="c-tel tel">
                    {c.telefono ? telefono(c.telefono) : 'Sin teléfono'}
                  </td>
                  <td role="cell" className="c-ultimo">
                    {!c.ultimo ? 'Aún no compra' : c.pedidos ? <Hace iso={c.ultimo} ahora={ahora} /> : <>Pidió <Hace iso={c.ultimo} ahora={ahora} />, sin pagar</>}
                  </td>
                  <td role="cell" className="c-cuantos der">
                    {c.pedidos > 0 && (
                      <>
                        {numero(c.pedidos)}
                        <span className="chico"> {c.pedidos === 1 ? 'pedido' : 'pedidos'}</span>
                      </>
                    )}
                  </td>
                  <td role="cell" className="c-total der">
                    {c.totalCentavos > 0 && pesos(c.totalCentavos)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {!l.mal && <Paginas {...d} filas={d.filas.length} ir={(n) => l.ir(l.filtro, undefined, n)} />}
      </div>
    </div>
  )
}

export const Anuncia = () => null
