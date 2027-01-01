'use client'
/** La bolsa: una sola hoja donde cada producto deja su franja y su sombra; al lado, cantidades y total. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { FaltaEnvio } from '@/sol/FaltaEnvio'
import { colorDe, HojaPedido, HojaVacia } from '@/sol/HojaPedido'
import { LINEAS_SOL } from '@/sol/vestir'
import { api } from '../api'
import { useCarrito } from '../carrito'
import { pesos, whatsapp } from '../datos'

export function CajonCarrito() {
  const c = useCarrito()
  const router = useRouter()
  const d = useRef<HTMLDialogElement>(null)

  const [gratis, setGratis] = useState<number | null>(null)
  const conCosas = c.abierto && c.lineas.length > 0
  useEffect(() => {
    if (conCosas) api.envio().then((e) => setGratis(e.gratisDesde == null ? null : Math.round(e.gratisDesde * 100)), () => {})
  }, [conCosas])

  useEffect(() => {
    const el = d.current
    if (!el) return
    if (c.abierto && !el.open) el.showModal()
    if (!c.abierto && el.open) el.close()
  }, [c.abierto])

  const cerrar = () => c.abrir(false)
  const texto =
    'Hola, quiero pedir:\n' +
    c.lineas
      .map((l) => `${l.cantidad} x ${l.nombre}, ${pesos(l.precioCentavos * l.cantidad)}`)
      .join('\n') +
    `\nSubtotal: ${pesos(c.subtotal)}`

  const [color, letra] = colorDe(c.lineas)
  return (
    <dialog
      id="bolsa"
      ref={d}
      aria-labelledby="b-t"
      onClose={cerrar}
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrar()
      }}
      style={{ '--c': color, '--sobre': letra } as CSSProperties}
    >
      <div className={c.lineas.length ? 'panel' : 'panel panel-vacio'}>
        <div className="arriba">
          <h2 id="b-t" className="n">
            Tu bolsa
          </h2>
          <button type="button" className="redondo" onClick={cerrar} aria-label="Cerrar bolsa">
            <svg className="i" aria-hidden="true">
              <use href="#i-cerrar" />
            </svg>
          </button>
        </div>
        {c.lineas.length ? (
          <>
            {c.abierto && <HojaPedido lineas={c.lineas} rev={0.72} />}
            <ul className="cosas">
              {c.lineas.map((l) => (
                <li key={l.productoId}>
                  <h3>
                    <Link href={`/producto/${l.slug}`} onClick={cerrar}>
                      {l.nombre}
                    </Link>
                  </h3>
                  <span className="precio">{pesos(l.precioCentavos * l.cantidad)}</span>
                  <span className="contador" role="group" aria-label={`Cantidad de ${l.nombre}`}>
                    <button type="button" onClick={() => c.cambiar(l.productoId, l.cantidad - 1)} disabled={l.cantidad <= 1} aria-label={`Uno menos de ${l.nombre}`}>
                      <svg className="i" aria-hidden="true">
                        <use href="#i-menos" />
                      </svg>
                    </button>
                    <span aria-live="polite">{l.cantidad}</span>
                    <button type="button" onClick={() => c.cambiar(l.productoId, l.cantidad + 1)} disabled={l.cantidad >= l.stock} aria-label={`Agregar uno más de ${l.nombre}`}>
                      <svg className="i" aria-hidden="true">
                        <use href="#i-mas" />
                      </svg>
                    </button>
                  </span>
                  <button type="button" className="boton-texto" onClick={() => c.quitar(l.productoId)} aria-label={`Quitar ${l.nombre}`}>
                    Quitar
                  </button>
                  {l.cantidad > 1 && <span className="cada">{pesos(l.precioCentavos)} cada uno</span>}
                </li>
              ))}
            </ul>
            <div className="total">
              <FaltaEnvio llevas={c.subtotal} desde={gratis} />
              <p className="falta">El envío se calcula al pagar, según tu estado.</p>
              <a className="boton wa" href={whatsapp(texto)} target="_blank" rel="noopener">
                <svg className="i" aria-hidden="true">
                  <use href="#i-wa" />
                </svg>
                Pedir por WhatsApp
              </a>
            </div>
            <div className="cierre">
              <p className="g">
                <span>Subtotal</span>
                <span className="n">{pesos(c.subtotal)}</span>
              </p>
              <button
                type="button"
                className="boton pago"
                onClick={() => {
                  cerrar()
                  router.push('/checkout')
                }}
              >
                Continuar al pago
              </button>
            </div>
          </>
        ) : (
          <>
            {c.abierto && <HojaVacia />}
            <div className="vacia">
              <p className="n">Papel sin revelar</p>
              <p>Lo que agregues deja aquí su sombra.</p>
              <Link className="boton" href="/catalogo" onClick={cerrar}>
                Ver los productos
              </Link>
              <p className="salidas">
                {LINEAS_SOL.map((l) => (
                  <Link key={l.id} href={`/catalogo?linea=${encodeURIComponent(l.nombre)}`} onClick={cerrar}>
                    {l.nombre}
                  </Link>
                ))}
              </p>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
