'use client'
/** Foto con vuelo a la bolsa y bloque de compra de la ficha. Comparten el ref de la foto por id. */
import { useState } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { useCarrito } from '../carrito'
import { whatsapp } from '../datos'
import { volarABolsa } from '../vuelo'
import { FotoProducto } from './FotoProducto'
import s from './CompraProducto.module.css'

export function CompraProducto({ p, soloFoto = false }: { p: ProductoVista; soloFoto?: boolean }) {
  const carrito = useCarrito()
  const [cantidad, setCantidad] = useState(1)
  const max = Math.min(20, p.stock)

  if (soloFoto) {
    return (
      <div id={`foto-${p.slug}`} className={s.foto} style={{ viewTransitionName: `foto-${p.slug}` }}>
        <FotoProducto foto={p.foto} alt={p.nombre + (p.presentacion ? `, ${p.presentacion}` : '')} prioridad sizes="(min-width: 900px) 520px, 92vw" />
      </div>
    )
  }

  const pregunta = whatsapp(`Hola, tengo una pregunta sobre ${p.nombre}.`)
  return (
    <>
      <div className={s.compra}>
        {!p.ventaEnLinea ? (
          <>
            <a className="boton boton-primario" href={whatsapp(`Hola, quiero pedir ${p.nombre}.`)} target="_blank" rel="noopener">Pedir por WhatsApp</a>
            <p className={s.nota}>Este producto se vende por WhatsApp.</p>
          </>
        ) : p.disponible ? (
          <>
            <div className={s.cantidad} role="group" aria-label="Cantidad">
              <button type="button" onClick={() => setCantidad(cantidad - 1)} disabled={cantidad <= 1} aria-label="Uno menos">−</button>
              <span aria-live="polite">{cantidad}</span>
              <button type="button" onClick={() => setCantidad(cantidad + 1)} disabled={cantidad >= max} aria-label="Uno más">+</button>
            </div>
            <button
              type="button"
              className="boton boton-primario"
              onClick={() => {
                carrito.agregar(p, cantidad)
                volarABolsa(document.getElementById(`foto-${p.slug}`))
                setCantidad(1)
              }}
            >
              Agregar a la bolsa
            </button>
            <p className={s.existencia}>
              <span className={s.puntoVerde} aria-hidden="true" />
              En existencia{p.stock <= 5 ? `: quedan ${p.stock}` : ''}
            </p>
          </>
        ) : (
          <>
            <p className={s.nota}>Agotado por ahora.</p>
            <a className="boton boton-secundario" href={whatsapp(`Hola, avísenme cuando haya ${p.nombre}.`)} target="_blank" rel="noopener">Avísenme por WhatsApp</a>
          </>
        )}
      </div>
      {p.ventaEnLinea && p.disponible && (
        <a className={s.whats} href={pregunta} target="_blank" rel="noopener">Pregunta por WhatsApp</a>
      )}
    </>
  )
}
