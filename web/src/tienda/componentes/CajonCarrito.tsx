'use client'
/** La bolsa: panel que entra por la derecha. Cada producto va sobre el pigmento de su línea, con su huella. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { Lamina } from '@/sol/Lamina'
import { LINEAS_SOL, lineaDeSlug } from '@/sol/vestir'
import { useCarrito } from '../carrito'
import { pesos, whatsapp } from '../datos'

export function CajonCarrito() {
  const c = useCarrito()
  const router = useRouter()
  const d = useRef<HTMLDialogElement>(null)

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

  return (
    <dialog
      id="bolsa"
      ref={d}
      aria-labelledby="b-t"
      onClose={cerrar}
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrar()
      }}
    >
      <div className="panel">
        <div className="arriba">
          <h2 id="b-t">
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
            <ul className="cosas">
              {c.lineas.map((l, i) => {
                const linea = lineaDeSlug(l.slug)
                const foto = l.foto ? { url: l.foto, chica: l.foto, media: l.foto, grande: l.foto, alt: '' } : null
                return (
                  <li
                    key={l.productoId}
                    className={`l-${linea?.id ?? 'aromaterapia'}`}
                  >
                    <Link
                      href={`/producto/${l.slug}`}
                      onClick={cerrar}
                      tabIndex={-1}
                      aria-hidden="true"
                    >
                      <Lamina p={{ slug: l.slug, nombre: l.nombre, linea: linea?.nombre ?? '', foto } as never} mancha={`tarjeta-${i % 6}`} lugar={i} sizes="4rem" />
                    </Link>
                    <div>
                      <h3>
                        <Link href={`/producto/${l.slug}`} onClick={cerrar}>
                          {l.nombre}
                        </Link>
                      </h3>
                      <p>
                        <span
                          className="contador"
                          role="group"
                          aria-label={`Cantidad de ${l.nombre}`}
                        >
                          <button
                            type="button"
                            onClick={() => c.cambiar(l.productoId, l.cantidad - 1)}
                            aria-label={
                              l.cantidad === 1 ? `Quitar ${l.nombre}` : `Quitar uno de ${l.nombre}`
                            }
                          >
                            <svg className="i" aria-hidden="true">
                              <use href="#i-menos" />
                            </svg>
                          </button>
                          <span aria-live="polite">{l.cantidad}</span>
                          <button
                            type="button"
                            onClick={() => c.cambiar(l.productoId, l.cantidad + 1)}
                            disabled={l.cantidad >= l.stock}
                            aria-label={`Agregar uno más de ${l.nombre}`}
                          >
                            <svg className="i" aria-hidden="true">
                              <use href="#i-mas" />
                            </svg>
                          </button>
                        </span>
                        <span className="precio">{pesos(l.precioCentavos * l.cantidad)}</span>
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className="total">
              <p>
                <span>Envío</span>
                <span className="falta">Se calcula al pagar</span>
              </p>
              <p className="g">
                <span>Subtotal</span>
                <span>{pesos(c.subtotal)}</span>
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
              <a className="boton wa" target="_blank" rel="noopener" href={whatsapp(texto)}>
                <svg className="i" aria-hidden="true">
                  <use href="#i-wa" />
                </svg>
                Pedir por WhatsApp
              </a>
            </div>
          </>
        ) : (
          <div className="vacia">
            <p>Todavía no hay nada. Entra a una línea y elige.</p>
            <div className="puertas">
              {LINEAS_SOL.map((l) => (
                <Link key={l.id} className={`puerta l-${l.id}`} href={`/catalogo?linea=${encodeURIComponent(l.nombre)}`} onClick={cerrar}>
                  {l.nombre}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
