'use client'
import Link from 'next/link'
import { useRef } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { datosLinea, pesos, whatsapp } from '../datos'
import { useCarrito } from '../carrito'
import { volarABolsa } from '../vuelo'
import { FotoProducto } from './FotoProducto'
import s from './TarjetaProducto.module.css'

export function TarjetaProducto({ p, modo = 'cuadricula', prioridad = false }: { p: ProductoVista; modo?: 'cuadricula' | 'lista'; prioridad?: boolean }) {
  const carrito = useCarrito()
  const foto = useRef<HTMLDivElement>(null)
  const l = datosLinea(p.linea)
  return (
    <article className={`${s.tarjeta} ${modo === 'lista' ? s.lista : ''}`} style={{ ['--fondo' as string]: l.fondo, ['--punto' as string]: l.color }}>
      <Link className={s.foto} href={`/producto/${p.slug}`} aria-label={p.nombre} tabIndex={-1}>
        <div ref={foto} style={{ viewTransitionName: `foto-${p.slug}` }}>
          <FotoProducto foto={p.foto} alt={p.nombre + (p.presentacion ? `, ${p.presentacion}` : '')} prioridad={prioridad} />
        </div>
      </Link>
      <div className={s.cuerpo}>
        <span className="chip">{p.linea}</span>
        <h3 className={s.nombre}>
          <Link href={`/producto/${p.slug}`}>{p.nombre}</Link>
        </h3>
        {modo === 'lista' && p.descripcion && <p className={s.desc}>{p.descripcion}</p>}
        <div className={s.pie}>
          <span className={`precio ${s.precio}`}>{pesos(p.precioCentavos)}</span>
          {!p.ventaEnLinea ? (
            <a className={`boton boton-secundario ${s.chico}`} href={whatsapp(`Hola, me interesa ${p.nombre}.`)} target="_blank" rel="noopener">
              Pedir por WhatsApp
            </a>
          ) : p.disponible ? (
            <button
              type="button"
              className={`boton boton-secundario ${s.chico}`}
              aria-label={`Agregar ${p.nombre} a la bolsa`}
              onClick={() => {
                carrito.agregar(p)
                volarABolsa(foto.current)
              }}
            >
              Agregar
            </button>
          ) : (
            <span className={s.agotado}>Agotado</span>
          )}
        </div>
      </div>
    </article>
  )
}
