'use client'
/** Confirmación y seguimiento. Sirve para /pedido/[folio] y para /rastrear. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { VistaPedido } from '@/servicios/vistas'
import { api, ErrorApi, pedidoRecordado, recordarPedido } from '../api'
import { ESTADOS, fecha, pesos, whatsapp } from '../datos'
import s from './SeguimientoPedido.module.css'
import { rutaPedido } from '../ruta'

const PASOS = ['pendiente', 'pagado', 'preparando', 'enviado', 'entregado'] as const
const CERRADOS = ['cancelado', 'reembolsado']

export function SeguimientoPedido({ folio }: { folio?: string }) {
  const router = useRouter()
  const [pedido, setPedido] = useState<VistaPedido | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [buscando, setBuscando] = useState(false)
  const [folioForm, setFolioForm] = useState(folio ?? '')
  const [correoForm, setCorreoForm] = useState('')
  const correo = useRef<string | null>(null)
  const intentos = useRef(0)

  useEffect(() => {
    if (!folio) return
    correo.current = pedidoRecordado(folio)
    const consultar = async () => {
      if (!correo.current) return
      try {
        const p = await api.rastrear(folio, correo.current)
        setPedido(p)
        return p.estado
      } catch {
        return null
      }
    }
    consultar()
    // Mientras el pago está pendiente, revisa cada 4 s (máximo 2 minutos) por si llega el webhook.
    const t = setInterval(async () => {
      if (++intentos.current > 30) return clearInterval(t)
      const estado = await consultar()
      if (estado && estado !== 'pendiente') clearInterval(t)
    }, 4000)
    return () => clearInterval(t)
  }, [folio])

  const buscar = async (e: FormEvent) => {
    e.preventDefault()
    setBuscando(true)
    setError(null)
    try {
      const p = await api.rastrear(folioForm.trim().toUpperCase(), correoForm)
      recordarPedido(p.folio, correoForm.trim().toLowerCase())
      setPedido(p)
      router.replace(rutaPedido(p.folio))
    } catch (err) {
      setError(err instanceof ErrorApi ? err.message : 'Algo salió mal.')
    } finally {
      setBuscando(false)
    }
  }

  if (!pedido) {
    return (
      <div className={`contenedor ${s.caja}`}>
        <p className="antetitulo">Rastrear pedido</p>
        <h1>¿Dónde está mi <em>pedido</em>?</h1>
        <p className={s.sub}>Escribe el folio que te llegó por correo y el correo con el que compraste.</p>
        <form className={s.form} onSubmit={buscar}>
          <div className="campo">
            <label htmlFor="folio">Folio</label>
            <input id="folio" value={folioForm} onChange={(e) => setFolioForm(e.target.value)} required placeholder="SH-XXXXXXXXXX" autoComplete="off" />
          </div>
          <div className="campo">
            <label htmlFor="correo">Correo</label>
            <input id="correo" type="email" value={correoForm} onChange={(e) => setCorreoForm(e.target.value)} required autoComplete="email" />
          </div>
          {error && <p className="aviso-error" role="alert">{error}</p>}
          <button className="boton boton-primario" type="submit" disabled={buscando}>{buscando ? 'Buscando...' : 'Buscar pedido'}</button>
        </form>
      </div>
    )
  }

  const p = pedido
  const indice = PASOS.indexOf(p.estado as (typeof PASOS)[number])
  const nombre = p.clienteNombre.split(' ')[0]
  return (
    <div className={`contenedor ${s.caja}`}>
      <p className="antetitulo">Pedido <span className={s.mono}>{p.folio}</span></p>
      <h1>
        {p.estado === 'pendiente' && <>Esperando la <em>confirmación</em> del pago</>}
        {p.estado === 'pagado' && (folio ? <>Gracias, {nombre}. Tu pago <em>llegó</em></> : <>Tu pago llegó, ahora lo <em>preparamos</em></>)}
        {p.estado === 'preparando' && <>Estamos <em>preparando</em> tu pedido</>}
        {p.estado === 'enviado' && <>Tu pedido va en <em>camino</em></>}
        {p.estado === 'entregado' && <>Pedido <em>entregado</em></>}
        {p.estado === 'cancelado' && <>Pedido <em>cancelado</em></>}
        {p.estado === 'reembolsado' && <>Pedido <em>reembolsado</em></>}
      </h1>
      {p.estado === 'pendiente' && <p className={s.sub} role="status">Si ya pagaste, en unos segundos verás la confirmación aquí. Si pagaste en OXXO, se confirma cuando la tienda reciba el pago.</p>}
      {p.estado === 'pagado' && <p className={s.sub}>Te mandamos la confirmación por correo. Te avisaremos cuando salga a paquetería.</p>}
      {p.estado === 'cancelado' && <p className={s.sub}>No se hizo ningún cobro.</p>}
      {p.estado === 'reembolsado' && <p className={s.sub}>Devolvimos el pago al mismo medio. El banco puede tardar de 5 a 10 días hábiles en mostrarlo.</p>}
      {!CERRADOS.includes(p.estado) && (
        <ol className={s.linea} aria-label="Estado del pedido">
          {PASOS.map((e, i) => {
            const cuando = [...(p.historial ?? [])].reverse().find((h) => h.a === e)?.fecha
            return (
              <li key={e} className={indice >= i ? s.hecho : undefined} aria-current={indice === i ? 'step' : undefined}>
                {ESTADOS[e]}
                {cuando && indice >= i ? <span className={s.cuando}>{fecha(cuando)}</span> : null}
              </li>
            )
          })}
        </ol>
      )}
      {p.guia && <p className={s.guia}>Paquetería <strong>{p.paqueteria}</strong>, guía <span className={s.mono}>{p.guia}</span></p>}
      <section className={s.detalle} aria-label="Productos">
        <ul>
          {p.items.map((i) => (
            <li key={i.productoId}><span>{i.cantidad} × {i.nombre}</span><span className="precio">{pesos(i.subtotalCentavos)}</span></li>
          ))}
        </ul>
        <dl>
          {p.descuentoCentavos > 0 && <div><dt>Descuento{p.cuponCodigo ? ` (${p.cuponCodigo})` : ''}</dt><dd className="precio">−{pesos(p.descuentoCentavos)}</dd></div>}
          <div><dt>Envío a {p.envioCiudad}, {p.envioEstado}</dt><dd className="precio">{p.envioCentavos ? pesos(p.envioCentavos) : 'Gratis'}</dd></div>
          <div className={s.total}><dt>Total</dt><dd className="precio">{pesos(p.totalCentavos)}</dd></div>
        </dl>
        <p className={s.fecha}>Creado el {fecha(p.creadoEn)}{p.pagadoEn ? `, pagado el ${fecha(p.pagadoEn)}` : ''}</p>
      </section>
      <div className={s.acciones}>
        <Link href="/catalogo" className="boton boton-primario">Seguir comprando</Link>
        <a href={whatsapp(`Hola, pregunto por mi pedido ${p.folio}.`)} target="_blank" rel="noopener" className="boton boton-secundario">Ayuda por WhatsApp</a>
      </div>
    </div>
  )
}
