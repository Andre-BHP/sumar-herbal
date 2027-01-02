'use client'
/** Confirmación y seguimiento. Sirve para /pedido/[folio] y para /rastrear. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import type { VistaPedido } from '@/servicios/vistas'
import { api, ErrorApi, pedidoRecordado, recordarPedido } from '../api'
import { ESTADOS, fecha, pesos, whatsapp } from '../datos'
import { colorDe, HojaPedido, HojaVacia, slugDe } from '@/sol/HojaPedido'
import { Plancha } from '@/sol/Plancha'
import { rutaPedido } from '../ruta'

/** Un paso que ya quedó atrás no se lee como si faltara. */
const CUMPLIDO: Record<string, string> = { pendiente: 'Pedido recibido', preparando: 'Preparado' }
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
  const [esperando, setEsperando] = useState(!!folio)

  useEffect(() => {
    if (!folio) return
    correo.current = pedidoRecordado(folio)
    if (!correo.current) setEsperando(false)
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
    consultar().finally(() => setEsperando(false))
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

  // Con el correo recordado el pedido llega solo: mientras, papel sin revelar en vez del formulario.
  if (!pedido && esperando)
    return (
      <div className="compra-pagina compra-vacia" role="status">
        <HojaVacia />
        <div><h1 className="n">Revelando tu pedido</h1><p>Folio {folio}.</p></div>
      </div>
    )

  if (!pedido) {
    return (
      <div className="rastrear">
        <Plancha hoja="antioxidante-13-1" />
        <h1 className="n">¿Dónde está mi pedido?</h1>
        <div>
        <p>Escribe el folio que te llegó por correo y el correo con el que compraste.</p>
        <form className="forma" onSubmit={buscar}>
          <div className="campo">
            <label htmlFor="folio">Folio</label>
            <input id="folio" value={folioForm} onChange={(e) => setFolioForm(e.target.value)} required placeholder="SH-XXXXXXXXXX" autoComplete="off" />
          </div>
          <div className="campo">
            <label htmlFor="correo">Correo</label>
            <input id="correo" type="email" value={correoForm} onChange={(e) => setCorreoForm(e.target.value)} required autoComplete="email" />
          </div>
          {error && <p className="aviso-error" role="alert">{error}</p>}
          <button className="boton" type="submit" disabled={buscando}>{buscando ? 'Buscando...' : 'Buscar pedido'}</button>
        </form>
        </div>
      </div>
    )
  }

  const p = pedido
  const indice = PASOS.indexOf(p.estado as (typeof PASOS)[number])
  const nombre = p.clienteNombre.split(' ')[0]
  const enHoja = p.items.map((i) => ({ slug: slugDe(i.nombre), cantidad: i.cantidad }))
  const [color, letra] = colorDe(enHoja)
  const cerrado = CERRADOS.includes(p.estado)
  const gracias = p.estado === 'pagado'
  const momentos = (
    <ol className="momentos" aria-label="Estado del pedido">
      <Plancha hoja={enHoja[0].slug} />
      {PASOS.map((e, i) => {
        const cuando = [...(p.historial ?? [])].reverse().find((h) => h.a === e)?.fecha
        return (
          <li key={e} data-hecho={indice >= i || undefined} aria-current={indice === i ? 'step' : undefined}>
            <b>{(indice > i && CUMPLIDO[e]) || ESTADOS[e]}</b>
            <span>{cuando && indice >= i ? fecha(cuando) : 'Falta'}</span>
          </li>
        )
      })}
    </ol>
  )
  return (
    <div className="pedido" data-estado={gracias ? 'gracias' : cerrado ? 'cerrado' : 'camino'} style={{ '--c': color, '--sobre': letra } as CSSProperties}>
      <style>{`:root{--pie:${color};--pie-letra:${letra}}`}</style>
      <HojaPedido lineas={enHoja} rev={cerrado ? 0.1 : p.estado === 'pendiente' ? 0.5 : 1} />
      <header>
        <h1 className="n">
          {p.estado === 'pendiente' && 'Esperando la confirmación del pago'}
          {gracias && (folio ? <><small>Gracias, {nombre}.</small> Tu pago llegó</> : 'Tu pago llegó, ahora lo preparamos')}
          {p.estado === 'preparando' && 'Estamos preparando tu pedido'}
          {p.estado === 'enviado' && 'Tu pedido va en camino'}
          {p.estado === 'entregado' && 'Pedido entregado'}
          {p.estado === 'cancelado' && 'Pedido cancelado'}
          {p.estado === 'reembolsado' && 'Pedido reembolsado'}
        </h1>
        <p>Pedido <b className="folio">{p.folio}</b></p>
        {p.estado === 'pendiente' && <p role="status">Si ya pagaste, en unos segundos verás la confirmación aquí. Si pagaste en OXXO, se confirma cuando la tienda reciba el pago.</p>}
        {gracias && <p>Te mandamos la confirmación por correo. Te avisaremos cuando salga a paquetería.</p>}
        {p.estado === 'cancelado' && <p>No se hizo ningún cobro.</p>}
        {p.estado === 'reembolsado' && <p>Devolvimos el pago al mismo medio. El banco puede tardar de 5 a 10 días hábiles en mostrarlo.</p>}
        {p.guia && <p className="guia">Paquetería {p.paqueteria}, guía <b className="n">{p.guia}</b></p>}
      </header>
      {!cerrado && momentos}
      <section className="resumen" aria-label="Productos">
        <ul>
          {p.items.map((i) => (
            <li key={i.productoId}><span>{i.cantidad} × {i.nombre}</span><span className="precio">{pesos(i.subtotalCentavos)}</span></li>
          ))}
        </ul>
        <dl>
          {p.descuentoCentavos > 0 && <div><dt>Descuento{p.cuponCodigo ? ` (${p.cuponCodigo})` : ''}</dt><dd className="precio">−{pesos(p.descuentoCentavos)}</dd></div>}
          <div><dt>Envío a {p.envioCiudad}, {p.envioEstado}</dt><dd className="precio">{p.envioCentavos ? pesos(p.envioCentavos) : 'Gratis'}</dd></div>
          <div className="total-final"><dt>Total</dt><dd className="precio">{pesos(p.totalCentavos)}</dd></div>
        </dl>
        <p>Creado el {fecha(p.creadoEn)}{p.pagadoEn ? `, pagado el ${fecha(p.pagadoEn)}` : ''}</p>
        <p className="salidas">
          <Link href="/catalogo" className="boton">Seguir comprando</Link>
          <a href={whatsapp(`Hola, pregunto por mi pedido ${p.folio}.`)} target="_blank" rel="noopener" className="boton boton-secundario">Ayuda por WhatsApp</a>
        </p>
      </section>
    </div>
  )
}
