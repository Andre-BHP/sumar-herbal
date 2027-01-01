'use client'
/** Precio, cantidad, existencia y agregar, juntos. En celular, al bajar, el precio y el botón se quedan a la mano. */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { createPortal } from 'react-dom'
import { useCarrito } from '../carrito'
import { pesos, whatsapp } from '../datos'
import { frasco, vuela } from '@/sol/vestir'

export function CompraProducto({ p, style }: { p: ProductoVista; style: CSSProperties }) {
  const bloque = useRef<HTMLDivElement>(null)
  const [abajo, setAbajo] = useState(false)
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setAbajo(!e.isIntersecting && e.boundingClientRect.top < 0))
    o.observe(bloque.current!)
    return () => o.disconnect()
  }, [])
  const carrito = useCarrito()
  const [cantidad, setCantidad] = useState(1)
  const max = Math.min(20, p.stock)
  const r = frasco(p.slug, p.foto?.chica)

  const agrega = (n: number) => {
    carrito.agregar(r ? { ...p, foto: { chica: r.src } } : p, n)
    vuela(document.querySelector('.giro-foto'), r?.src)
    setCantidad(1)
  }
  const pregunta = whatsapp(`Hola, tengo una pregunta sobre ${p.nombre}.`)
  return (
    <>
      <div ref={bloque} className="p compra" style={style}>
        {!p.ventaEnLinea ? (
          <>
            <span className="precio">{pesos(p.precioCentavos)}</span>
            <a
              className="boton boton-primario"
              href={whatsapp(`Hola, quiero pedir ${p.nombre}.`)}
              target="_blank"
              rel="noopener"
            >
              Pedir por WhatsApp
            </a>
            <p className="nota">Este producto se vende por WhatsApp.</p>
          </>
        ) : p.disponible ? (
          <>
            <span className="precio">{pesos(p.precioCentavos)}</span>
            <p className="existencia">
              En existencia{p.stock <= 5 ? `: quedan ${p.stock}` : ''}
            </p>
            <span className="contador" role="group" aria-label="Cantidad">
              <button
                type="button"
                onClick={() => setCantidad(cantidad - 1)}
                disabled={cantidad <= 1}
                aria-label="Uno menos"
              >
                <svg className="i" aria-hidden="true">
                  <use href="#i-menos" />
                </svg>
              </button>
              <span aria-live="polite">{cantidad}</span>
              <button
                type="button"
                onClick={() => setCantidad(cantidad + 1)}
                disabled={cantidad >= max}
                aria-label="Uno más"
              >
                <svg className="i" aria-hidden="true">
                  <use href="#i-mas" />
                </svg>
              </button>
            </span>
            <button
              type="button"
              className="boton"
              onClick={() => agrega(cantidad)}
            >
              Agregar a la bolsa
            </button>
          </>
        ) : (
          <>
            <span className="precio">{pesos(p.precioCentavos)}</span>
            <p className="nota">Agotado por ahora.</p>
            <a
              className="boton boton-secundario"
              href={whatsapp(`Hola, avísenme cuando haya ${p.nombre}.`)}
              target="_blank"
              rel="noopener"
            >
              Avísenme por WhatsApp
            </a>
          </>
        )}
        {p.ventaEnLinea && p.disponible && (
          <a className="whats" href={pregunta} target="_blank" rel="noopener">
            Pregunta por WhatsApp
          </a>
        )}
      </div>
      {p.ventaEnLinea && p.disponible && abajo && createPortal(
        <div className="a-la-mano">
          <span className="precio">{pesos(p.precioCentavos * cantidad)}</span>
          <button type="button" className="boton" onClick={() => agrega(cantidad)}>
            {cantidad > 1 ? `Agregar ${cantidad}` : 'Agregar'}
          </button>
        </div>,
        document.body,
      )}
    </>
  )
}
