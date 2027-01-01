/** Un cliente: cómo contactarlo, qué ha comprado y qué se lleva más. Pintado en el servidor. */
import Link from 'next/link'
import { Copia } from './cliente/Pedido'
import { enlaceTel, fecha, numero, pesos, saludo, telefono } from './formato'
import { Icono } from './Icono'
import { Impreso } from './Impreso'
import { Estado, Frasco, Hace } from './piezas'
import type { DetalleCliente } from './tipos'

/** Igual que en la cuenta del cliente: la impresión se revela conforme avanza el pedido. */
const REVELADO: Record<string, number> = { pendiente: 0.3, pagado: 0.5, preparando: 0.7, enviado: 0.85, entregado: 1 }

export function Cliente({ c, ahora }: { c: DetalleCliente; ahora: string }) {
  return (
    <div className="cliente">
      <header className="cabeza">
        <Link className="vuelve" href="/panel/clientes">
          <Icono n="atras" /> Clientes
        </Link>
        <h1>{c.nombre}</h1>
        <p>
          {c.compras.length ? 'Compra desde el' : 'Abrió su cuenta el'} {fecha(c.compras.at(-1)?.creado ?? c.desde).split(',')[0]}
          {c.cuenta ? '' : ', sin cuenta en la tienda'}
        </p>
      </header>
      <section className="cliente-datos" aria-labelledby="datos-t">
        <h2 id="datos-t">Contacto</h2>
        {c.telefono && <Copia texto={telefono(c.telefono)} que="Teléfono copiado" />}
        <Copia texto={c.email} que="Correo copiado" />
        {c.lugar && <p className="nota">{c.lugar}</p>}
        {c.telefono && (
          <div className="botones">
            <a className="b linea" href={saludo(c.telefono, c.nombre)} target="_blank" rel="noopener">
              <Icono n="whats" /> WhatsApp
            </a>
            <a className="b linea" href={enlaceTel(c.telefono)}>
              <Icono n="telefono" /> Llamar
            </a>
          </div>
        )}
      </section>
      <section className="compras" aria-labelledby="compras-t">
        <h2 id="compras-t">
          {c.pedidos ? `Ha comprado ${pesos(c.totalCentavos)} en ${numero(c.pedidos)} ${c.pedidos === 1 ? 'pedido' : 'pedidos'}` : 'Todavía no completa una compra'}
        </h2>
        {c.compras.length > 0 && (
          <ul>
            {c.compras.map((p) => (
              <li key={p.id}>
                <Impreso de={p.articulos} rev={REVELADO[p.estado] ?? 0.15} />
                <span className="dos">
                  <Link href={`/panel/pedidos/${p.id}`}>{p.folio}</Link>
                  <Hace iso={p.creado} ahora={ahora} />
                </span>
                <Estado e={p.estado} />
                <b className="monto">{pesos(p.totalCentavos)}</b>
              </li>
            ))}
          </ul>
        )}
        {c.compras.length === 50 && <p className="nota">Se muestran los 50 más recientes.</p>}
      </section>
      {c.lleva.length > 0 && (
        <section className="se-lleva" aria-labelledby="lleva-t">
          <h2 id="lleva-t">Lo que más se lleva</h2>
          <ul className="chicos">
            {c.lleva.map((a) => (
              <li key={a.id}>
                <Frasco a={a} />
                <Link href={`/panel/productos/${a.id}`}>{a.nombre}</Link>
                <span className="quedan">{a.piezas === 1 ? '1 pieza' : `${numero(a.piezas)} piezas`}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
