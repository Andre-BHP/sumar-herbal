'use client'
/** La bolsa de la muestra D: panel que entra por la derecha, con lo nuevo que cae y rebota. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { LINEAS_PATIO, paletaDe, retrato, vars } from '@/patio/vestir'
import { useCarrito } from '../carrito'
import { pesos, whatsapp } from '../datos'

export function CajonCarrito() {
  const c = useCarrito()
  const router = useRouter()
  const d = useRef<HTMLDialogElement>(null)
  const vistos = useRef<Set<number> | null>(null)

  useEffect(() => {
    const el = d.current
    if (!el) return
    if (c.abierto && !el.open) el.showModal()
    if (!c.abierto && el.open) el.close()
  }, [c.abierto])

  // Lo que entra mientras la bolsa está abierta cae y rebota (dis-059).
  const nuevos = new Set<number>()
  if (vistos.current)
    for (const l of c.lineas) if (!vistos.current.has(l.productoId)) nuevos.add(l.productoId)
  useEffect(() => {
    vistos.current = new Set(c.lineas.map((l) => l.productoId))
  }, [c.lineas])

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
          <h2 id="b-t" style={{ margin: 0 }}>
            Tu bolsa
          </h2>
          <button type="button" className="redondo" onClick={cerrar} aria-label="Cerrar bolsa">
            <svg className="i" aria-hidden="true">
              <use href="#i-cerrar" />
            </svg>
          </button>
        </div>
        <div style={{ height: '1.4rem', flex: 'none' }} />
        {c.lineas.length ? (
          <>
            <ul className="cosas">
              {c.lineas.map((l) => {
                const r = retrato(l.slug, l.foto)
                const foto = r?.src ?? l.foto
                return (
                  <li
                    key={l.productoId}
                    className={nuevos.has(l.productoId) ? 'cae' : undefined}
                    style={vars(paletaDe(l.slug, ''))}
                  >
                    <Link
                      className="arco"
                      href={`/producto/${l.slug}`}
                      onClick={cerrar}
                      tabIndex={-1}
                      aria-hidden="true"
                    >
                      {foto ? <img src={foto} alt="" loading="lazy" /> : null}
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
            <p>Todavía no hay nada. Entra a un patio y elige.</p>
            <div className="puertas">
              {LINEAS_PATIO.map((l) => {
                const r = retrato(l.inicial)
                return (
                  <Link
                    key={l.id}
                    className="puerta"
                    href={`/#${l.id}`}
                    style={vars(l.paleta)}
                    onClick={cerrar}
                  >
                    <span className="arco">
                      {r ? <img src={r.src} alt="" width={r.w} height={r.h} loading="lazy" /> : null}
                    </span>
                    <span>{l.corto ?? l.nombre}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
