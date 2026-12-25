'use client'
/** Foto con vuelo a la bolsa y bloque de compra de la ficha. Comparten el ref de la foto por id. */
import { useState } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { useCarrito } from '../carrito'
import { pesos, whatsapp } from '../datos'
import { volarABolsa } from '../vuelo'
import { FotoProducto } from './FotoProducto'
import { retrato } from '@/patio/vestir'
import s from './CompraProducto.module.css'

export function CompraProducto({ p, soloFoto = false }: { p: ProductoVista; soloFoto?: boolean }) {
  const carrito = useCarrito()
  const [cantidad, setCantidad] = useState(1)
  const max = Math.min(20, p.stock)
  const r = retrato(p.slug, p.foto?.chica)

  if (soloFoto) {
    return (
      <div
        id={`foto-${p.slug}`}
        className={`vitrina ${s.foto}`}
        style={{ viewTransitionName: `foto-${p.slug}` }}
      >
        {r ? (
          <>
            {/* La sombra usa la misma foto y va primero: si no lleva la prioridad, la precarga sale sin ella. */}
            <img className="sombra" src={r.src} alt="" width={r.w} height={r.h} fetchPriority="high" />
            <img
              src={r.src}
              alt={p.nombre + (p.presentacion ? `, ${p.presentacion}` : '')}
              width={r.w}
              height={r.h}
              fetchPriority="high"
            />
          </>
        ) : (
          <FotoProducto
            foto={p.foto}
            alt={p.nombre + (p.presentacion ? `, ${p.presentacion}` : '')}
            prioridad
            sizes="(min-width: 900px) 520px, 92vw"
          />
        )}
      </div>
    )
  }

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
                volarABolsa(document.getElementById(`foto-${p.slug}`))
                setCantidad(1)
              }}
            >
              <svg className="i" aria-hidden="true">
                <use href="#i-bolsa" />
              </svg>
              Agregar a la bolsa
            </button>
            <p className={s.existencia}>
              <span className={s.puntoVerde} aria-hidden="true" />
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
