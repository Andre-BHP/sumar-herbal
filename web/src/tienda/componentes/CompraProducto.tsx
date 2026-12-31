'use client'
/** Bloque de compra de la ficha. Al agregar, la lámina del producto (por id) vuelve a revelar su planta. */
import { useState } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { useCarrito } from '../carrito'
import { pesos, whatsapp } from '../datos'
import { frasco, revelar } from '@/sol/vestir'
import s from './CompraProducto.module.css'

export function CompraProducto({ p }: { p: ProductoVista }) {
  const carrito = useCarrito()
  const [cantidad, setCantidad] = useState(1)
  const max = Math.min(20, p.stock)
  const r = frasco(p.slug, p.foto?.chica)

  const pregunta = whatsapp(`Hola, tengo una pregunta sobre ${p.nombre}.`)
  return (
    <>
      <div className={s.compra}>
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
            <p className={s.nota}>Este producto se vende por WhatsApp.</p>
          </>
        ) : p.disponible ? (
          <>
            <span className="precio">{pesos(p.precioCentavos)}</span>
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
              onClick={() => {
                carrito.agregar(r ? { ...p, foto: { chica: r.src } } : p, cantidad)
                revelar(document.getElementById(`foto-${p.slug}`))
                setCantidad(1)
              }}
            >
              Agregar a la bolsa
            </button>
            <p className={s.existencia}>
              En existencia{p.stock <= 5 ? `: quedan ${p.stock}` : ''}
            </p>
          </>
        ) : (
          <>
            <span className="precio">{pesos(p.precioCentavos)}</span>
            <p className={s.nota}>Agotado por ahora.</p>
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
      </div>
      {p.ventaEnLinea && p.disponible && (
        <a className={s.whats} href={pregunta} target="_blank" rel="noopener">
          Pregunta por WhatsApp
        </a>
      )}
    </>
  )
}
