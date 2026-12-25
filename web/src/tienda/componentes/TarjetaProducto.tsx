'use client'
/** Pieza del catálogo con la piel del patio: vitrina del color del producto, retrato 3D y agregador. */
import Link from 'next/link'
import { useRef, type RefObject } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { paletaDe, retrato, vars } from '@/patio/vestir'
import { pesos, whatsapp } from '../datos'
import { useCarrito } from '../carrito'
import { volarABolsa } from '../vuelo'

export function Agregador({
  p,
  origen,
}: {
  p: ProductoVista
  origen?: RefObject<HTMLElement | null>
}) {
  const c = useCarrito()
  const n = c.lineas.find((l) => l.productoId === p.id)?.cantidad ?? 0
  if (!p.ventaEnLinea)
    return (
      <a
        className="boton boton-secundario"
        href={whatsapp(`Hola, me interesa ${p.nombre}.`)}
        target="_blank"
        rel="noopener"
      >
        Pedir por WhatsApp
      </a>
    )
  if (!p.disponible) return <span className="agotado">Agotado</span>
  const r = retrato(p.slug, p.foto?.chica)
  return (
    <span className="agregador">
      {n === 0 ? (
        <button
          type="button"
          className="boton"
          aria-label={`Agregar ${p.nombre}`}
          onClick={() => {
            c.agregar({ ...p, foto: r ? { chica: r.src } : p.foto })
            volarABolsa(origen?.current ?? null)
          }}
        >
          <svg className="i" aria-hidden="true">
            <use href="#i-bolsa" />
          </svg>
          Agregar
        </button>
      ) : (
        <span className="contador" role="group" aria-label={`Cantidad de ${p.nombre}`}>
          <button
            type="button"
            onClick={() => c.cambiar(p.id, n - 1)}
            aria-label={`Quitar uno de ${p.nombre}`}
          >
            <svg className="i" aria-hidden="true">
              <use href="#i-menos" />
            </svg>
          </button>
          <span aria-live="polite">{n}</span>
          <button
            type="button"
            onClick={() => c.agregar(p)}
            disabled={n >= Math.min(20, p.stock)}
            aria-label={`Agregar uno más de ${p.nombre}`}
          >
            <svg className="i" aria-hidden="true">
              <use href="#i-mas" />
            </svg>
          </button>
        </span>
      )}
    </span>
  )
}

export function TarjetaProducto({
  p,
  prioridad = false,
}: {
  p: ProductoVista
  prioridad?: boolean
}) {
  const vitrina = useRef<HTMLAnchorElement>(null)
  const r = retrato(p.slug, p.foto?.chica)
  return (
    <article className="pieza" data-slug={p.slug} style={vars(paletaDe(p.slug, p.linea))}>
      <Link
        ref={vitrina}
        className="vitrina"
        href={`/producto/${p.slug}`}
        aria-label={`Ver ${p.nombre}`}
        style={{ viewTransitionName: `foto-${p.slug}` }}
      >
        {r ? (
          <>
            <img
              className="sombra"
              src={r.src}
              alt=""
              width={r.w}
              height={r.h}
              loading="lazy"
              decoding="async"
            />
            <img
              src={r.src}
              alt=""
              width={r.w}
              height={r.h}
              loading={prioridad ? 'eager' : 'lazy'}
              fetchPriority={prioridad ? 'high' : undefined}
              decoding="async"
            />
          </>
        ) : p.foto ? (
          <img
            className="foto-plana"
            src={p.foto.media || p.foto.url}
            alt=""
            loading={prioridad ? 'eager' : 'lazy'}
            decoding="async"
          />
        ) : null}
        <span className="ver">
          <svg className="i" aria-hidden="true">
            <use href="#i-der" />
          </svg>
        </span>
      </Link>
      <div className="abajo">
        <h3>
          <Link href={`/producto/${p.slug}`}>{p.nombre}</Link>
        </h3>
        <div className="fila">
          <span className="precio">{pesos(p.precioCentavos)}</span>
          <Agregador p={p} origen={vitrina} />
        </div>
      </div>
    </article>
  )
}
