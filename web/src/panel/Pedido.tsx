/** Un pedido completo en una pantalla: qué sigue, qué lleva, para quién es y qué ha pasado. */
import Link from 'next/link'
import type { Rol } from '../payload/permisos'
import { Copia, CopiaDireccion, Cuando, Deshacer, EstadoVivo, Sigue } from './cliente/Pedido'
import { enlaceTel, enlaceWhats, PASO, pesos, telefono } from './formato'
import { Icono } from './Icono'
import { Impreso } from './Impreso'
import { Frasco } from './piezas'
import type { DetallePedido } from './tipos'
import { pub } from '@/tienda/ruta'

const VUELVE = { pagado: ['preparar', 'Por preparar'], preparando: ['enviar', 'Por enviar'], enviado: ['enviados', 'Enviados'], entregado: ['enviados', 'Enviados'] } as Record<string, [string, string]>

export function Pedido({ p, rol, habitual }: { p: DetallePedido; rol: Rol; habitual: string }) {
  const [ver, donde] = VUELVE[p.estado] ?? ['todos', 'Todos']
  return (
    <div className="pedido">
      <header className="cabeza">
        <Link className="vuelve" href={`/panel/pedidos?ver=${ver}`}>
          <Icono n="atras" /> {donde}
        </Link>
        <h1>{p.cliente}</h1>
        <p className="bajo-titulo">
          <EstadoVivo p={p} />
          <Copia texto={p.folio} que="Folio copiado" />
          <Cuando iso={p.creado} />
        </p>
      </header>

      <Impreso de={p.articulos} max={6} />

      <div className="pedido-izq">
        <Sigue p={p} habitual={habitual} />
        <section className="recibo" aria-labelledby="t-recibo">
          <h2 id="t-recibo">{p.piezas === 1 ? 'Lleva 1 pieza' : `Lleva ${p.piezas} piezas`}</h2>
          <ul>
            {p.articulos.map((a) => (
              <li key={a.id}>
                <Frasco a={a} w={64} />
                <span className="que">
                  {a.nombre}
                  <small>
                    {a.cantidad} por {pesos(a.precioCentavos)}
                  </small>
                </span>
                <b>{pesos(a.precioCentavos * a.cantidad, true)}</b>
              </li>
            ))}
          </ul>
          <dl>
            <div>
              <dt>Productos</dt>
              <dd>{pesos(p.subtotalCentavos, true)}</dd>
            </div>
            {p.descuentoCentavos > 0 && (
              <div>
                <dt>Descuento{p.cupon ? ` con ${p.cupon}` : ''}</dt>
                <dd>{pesos(-p.descuentoCentavos, true)}</dd>
              </div>
            )}
            <div>
              <dt>Envío</dt>
              <dd>{p.envioCentavos ? pesos(p.envioCentavos, true) : 'Gratis'}</dd>
            </div>
            <div className="total">
              <dt>Total</dt>
              <dd>{pesos(p.totalCentavos, true)}</dd>
            </div>
          </dl>
          {p.pago && (
            <p className="nota">
              Pagado con {p.pago.proveedor}, referencia {p.pago.referencia}
            </p>
          )}
        </section>
      </div>

      <div className="pedido-der">
        <section className="para" aria-labelledby="t-para">
          <h2 id="t-para">Se envía a</h2>
          <address>
            {p.calle}
            <br />
            Col. {p.colonia}, C.P. {p.cp}
            <br />
            {p.ciudad}, {p.estadoEnvio}
            {p.referencias && <span className="ref">{p.referencias}</span>}
          </address>
          <p className="contacto">
            <span>{telefono(p.telefono)}</span>
            <span>{p.email}</span>
          </p>
          <div className="botones">
            <a className="b linea" href={enlaceWhats(p.telefono, p.cliente, p.folio)} target="_blank" rel="noopener">
              <Icono n="whats" /> WhatsApp
            </a>
            <a className="b linea" href={enlaceTel(p.telefono)}>
              <Icono n="telefono" /> Llamar
            </a>
            <CopiaDireccion p={p} />
          </div>
        </section>
        {p.notas && (
          <section aria-labelledby="t-notas">
            <h2 id="t-notas">Nota del cliente</h2>
            <p className="nota-cliente">{p.notas}</p>
          </section>
        )}
        <section aria-labelledby="t-papeles">
          <h2 id="t-papeles">Para imprimir</h2>
          <div className="botones">
            <a className="b linea" href={pub(`/panel/etiquetas?ids=${p.id}`)} target="_blank" rel="noopener">
              <Icono n="etiqueta" /> Etiqueta de envío
            </a>
            <a className="b linea" href={pub(`/panel/pedido/${p.id}?doc=comprobante`)} target="_blank" rel="noopener">
              <Icono n="imprimir" /> Comprobante
            </a>
          </div>
        </section>
        <section aria-labelledby="t-pasos">
          <h2 id="t-pasos">Qué ha pasado</h2>
          <ol className="pasos">
            {[...p.historial].reverse().map((h, i) => (
              <li key={i} className={`e-${h.a}`}>
                <b>{PASO[h.a]}</b>
                <span>
                  {h.por}, <Cuando iso={h.fecha} />
                </span>
                {h.nota && <span>{h.nota}</span>}
              </li>
            ))}
          </ol>
        </section>
        <Deshacer p={p} rol={rol} />
      </div>
    </div>
  )
}
