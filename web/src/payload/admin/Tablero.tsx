/**
 * Tablero del panel (Gambit mano-erp): un indicador protagonista (pedidos por atender), un solo botón
 * sólido, cifras en mono tabular, estado con punto y palabra, y cada gráfica con su tabla equivalente.
 * Las cifras no se animan: el panel se abre a diario (MANO_PANEL_ADMIN.md 1.1).
 */
import type { Payload } from 'payload'
import { ESTADOS, type EstadoOrden } from '../../comercio/tipos'
import { comparar, datosTablero, type Barra } from '../../servicios/tablero'
import { ETIQUETAS_ESTADO } from '../colecciones/pedidos'
import { esPersonal, puede } from '../permisos'
import s from './tablero.module.css'

const pesos = (c: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: c % 100 ? 2 : 0 }).format(c / 100)

const TONO: Record<EstadoOrden, string> = {
  pendiente: 'aviso',
  pagado: 'info',
  preparando: 'info',
  enviado: 'info',
  entregado: 'ok',
  cancelado: 'neutro',
  reembolsado: 'peligro',
}

function Barras({ titulo, datos, id }: { titulo: string; datos: Barra[]; id: string }) {
  const max = Math.max(1, ...datos.map((d) => d.centavos))
  const total = datos.reduce((a, d) => a + d.centavos, 0)
  const ancho = 100 / datos.length
  return (
    <figure className={s.grafica} aria-labelledby={`${id}-t`}>
      <figcaption id={`${id}-t`} className={s.titulo}>
        {titulo} <span className={s.num}>{pesos(total)}</span>
      </figcaption>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className={s.svg} role="img" aria-label={`${titulo}: ${pesos(total)} en total. La tabla de abajo tiene cada valor.`}>
        <line x1="0" x2="100" y1="39.75" y2="39.75" className={s.eje} />
        {datos.map((d, i) => {
          const h = (d.centavos / max) * 36
          return <rect key={d.desde} x={i * ancho + ancho * 0.18} width={ancho * 0.64} y={39.5 - h} height={Math.max(h, d.centavos ? 0.6 : 0)} rx="0.6" className={s.barra} />
        })}
      </svg>
      <div className={s.ejeX} aria-hidden="true">
        <span>{datos[0]?.etiqueta}</span>
        <span>{datos.at(-1)?.etiqueta}</span>
      </div>
      <details className={s.detalle}>
        <summary>Ver la tabla</summary>
        <table className={s.tabla}>
          <thead>
            <tr><th scope="col">Desde</th><th scope="col" className={s.der}>Pedidos</th><th scope="col" className={s.der}>Ventas</th></tr>
          </thead>
          <tbody>
            {datos.map((d) => (
              <tr key={d.desde}><td>{d.etiqueta}</td><td className={s.num}>{d.pedidos}</td><td className={s.num}>{pesos(d.centavos)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

export async function Tablero({ payload, user }: { payload: Payload; user?: { rol?: string; nombre?: string } | null }) {
  if (!esPersonal(user?.rol) || !puede(user?.rol, 'tablero', 'leer')) return null
  let d
  try {
    d = await datosTablero(payload)
  } catch (e) {
    console.error('[Tablero]', e)
    return (
      <section className={s.tablero} role="alert">
        <p>No se pudieron cargar las cifras. Recarga la página; si sigue igual, revisa la conexión con la base de datos.</p>
      </section>
    )
  }
  const pedidos = '/admin/collections/pedidos'
  const porAtender = `${pedidos}?where[or][0][estado][equals]=pagado&where[or][1][estado][equals]=preparando`
  const mov = puede(user?.rol, 'bitacora', 'leer')
    ? (await payload.find({ collection: 'bitacora', sort: '-createdAt', limit: 5, depth: 0, overrideAccess: true })).docs
    : []
  const hora = new Intl.DateTimeFormat('es-MX', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Mexico_City' })

  return (
    <section className={s.tablero} aria-labelledby="tablero-titulo">
      <h2 id="tablero-titulo" className={s.saludo}>Hola{user?.nombre ? `, ${user.nombre.split(' ')[0]}` : ''}</h2>
      <div className={s.bento}>
        <article className={`${s.tarjeta} ${s.protagonista}`}>
          <h3 className={s.titulo}>Pedidos por atender</h3>
          <p className={s.cifra}>{d.porAtender}</p>
          <p className={s.ayuda}>
            {d.porAtender === 0
              ? 'Nada pendiente. Los pedidos nuevos aparecen aquí en cuanto se pagan.'
              : `${d.porEstado.pagado} pagados por preparar y ${d.porEstado.preparando} en preparación.`}
          </p>
          <a className={s.primario} href={porAtender}>Atender pedidos</a>
        </article>

        <article className={s.tarjeta}>
          <h3 className={s.titulo}>Hoy</h3>
          <p className={s.monto}>{pesos(d.hoy.centavos)}</p>
          <p className={s.ayuda}>{d.hoy.pedidos === 1 ? '1 pedido pagado' : `${d.hoy.pedidos} pedidos pagados`}</p>
        </article>
        <article className={s.tarjeta}>
          <h3 className={s.titulo}>Últimos 7 días</h3>
          <p className={s.monto}>{pesos(d.semana.centavos)}</p>
          <p className={s.ayuda}>{comparar(d.semana.centavos, d.semana.anterior, 'los 7 días anteriores')}</p>
        </article>
        <article className={s.tarjeta}>
          <h3 className={s.titulo}>Este mes</h3>
          <p className={s.monto}>{pesos(d.mes.centavos)}</p>
          <p className={s.ayuda}>{comparar(d.mes.centavos, d.mes.anterior, 'el mismo corte del mes pasado')}</p>
        </article>
        <article className={s.tarjeta}>
          <h3 className={s.titulo}>Ticket promedio</h3>
          <p className={s.monto}>{pesos(d.ticketPromedio)}</p>
          <p className={s.ayuda}>Últimos 30 días</p>
        </article>

        <article className={`${s.tarjeta} ${s.ancha}`}>
          <h3 className={s.titulo}>Pedidos por estado</h3>
          <ul className={s.estados}>
            {ESTADOS.map((e) => (
              <li key={e}>
                <a href={`${pedidos}?where[estado][equals]=${e}`} className={s.estado} data-tono={TONO[e]}>
                  <span className={s.punto} aria-hidden="true" />
                  <span>{ETIQUETAS_ESTADO[e]}</span>
                  <span className={s.num}>{d.porEstado[e]}</span>
                </a>
              </li>
            ))}
          </ul>
        </article>

        <article className={`${s.tarjeta} ${s.ancha}`}>
          <Barras id="dia" titulo="Ventas por día, últimos 14 días" datos={d.porDia} />
        </article>
        <article className={`${s.tarjeta} ${s.ancha}`}>
          <Barras id="semana" titulo="Ventas por semana, últimas 8 semanas" datos={d.porSemana} />
        </article>

        <article className={`${s.tarjeta} ${s.ancha}`}>
          <h3 className={s.titulo}>Poco stock</h3>
          {d.pocoStock.length === 0 ? (
            <p className={s.ayuda}>Todos los productos están arriba de su mínimo.</p>
          ) : (
            <table className={s.tabla}>
              <thead>
                <tr><th scope="col">Producto</th><th scope="col">Línea</th><th scope="col" className={s.der}>Quedan</th><th scope="col" className={s.der}>Mínimo</th></tr>
              </thead>
              <tbody>
                {d.pocoStock.map((p) => (
                  <tr key={p.id}>
                    <td><a href={`/admin/collections/productos/${p.id}`}>{p.nombre}</a></td>
                    <td>{p.linea}</td>
                    <td className={`${s.num} ${p.stock === 0 ? s.agotado : ''}`}>{p.stock === 0 ? 'Agotado' : p.stock}</td>
                    <td className={s.num}>{p.minimo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </article>

        <article className={`${s.tarjeta} ${s.ancha}`}>
          <h3 className={s.titulo}>Más vendidos, últimos 30 días</h3>
          {d.masVendidos.length === 0 ? (
            <p className={s.ayuda}>Todavía no hay ventas en este periodo.</p>
          ) : (
            <table className={s.tabla}>
              <thead>
                <tr><th scope="col">Producto</th><th scope="col" className={s.der}>Piezas</th><th scope="col" className={s.der}>Ventas</th></tr>
              </thead>
              <tbody>
                {d.masVendidos.map((p) => (
                  <tr key={p.id}><td>{p.nombre}</td><td className={s.num}>{p.unidades}</td><td className={s.num}>{pesos(p.centavos)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </article>

        {mov.length > 0 && (
          <article className={`${s.tarjeta} ${s.ancha}`}>
            <h3 className={s.titulo}>Últimos movimientos</h3>
            <ul className={s.movimientos}>
              {mov.map((m: any) => (
                <li key={m.id}>
                  <time className={s.num} dateTime={m.createdAt}>{hora.format(new Date(m.createdAt))}</time>
                  <span>{m.nombreUsuario}: {m.resumen}</span>
                </li>
              ))}
            </ul>
            <a className={s.secundario} href="/admin/collections/bitacora">Ver la bitácora</a>
          </article>
        )}

        <article className={`${s.tarjeta} ${s.ancha}`}>
          <h3 className={s.titulo}>Exportar a Excel</h3>
          <div className={s.acciones}>
            {puede(user?.rol, 'pedidos', 'exportar') && <a className={s.secundario} href="/api/tienda/admin/exportar?tipo=pedidos">Pedidos</a>}
            {puede(user?.rol, 'productos', 'exportar') && <a className={s.secundario} href="/api/tienda/admin/exportar?tipo=productos">Productos e inventario</a>}
            {puede(user?.rol, 'clientes', 'exportar') && <a className={s.secundario} href="/api/tienda/admin/exportar?tipo=clientes">Clientes</a>}
          </div>
        </article>
      </div>
    </section>
  )
}
