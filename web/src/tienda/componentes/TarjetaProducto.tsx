'use client'
/** Tarjeta de producto: el frasco sobre el pigmento de su línea. Con el producto en la bolsa, queda su huella en el papel. */
import Link from 'next/link'
import { useRef, type RefObject } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { Lamina } from '@/sol/Lamina'
import { frasco, revelar, tinte } from '@/sol/vestir'
import { pesos, whatsapp } from '../datos'
import { useCarrito } from '../carrito'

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
  const r = frasco(p.slug, p.foto?.chica)
  return (
    <span className="agregador">
      {n === 0 ? (
        <button
          type="button"
          className="boton"
          aria-label={`Agregar ${p.nombre}`}
          onClick={() => {
            c.agregar({ ...p, foto: r ? { chica: r.src } : p.foto })
            revelar(origen?.current)
          }}
        >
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

export function TarjetaProducto({ p, lugar = 0 }: { p: ProductoVista; lugar?: number }) {
  const vitrina = useRef<HTMLAnchorElement>(null)
  const lleva = useCarrito().lineas.some((l) => l.productoId === p.id)
  return (
    <article className={`pieza ${tinte(p.linea)}`} data-slug={p.slug} data-lleva={lleva || undefined}>
      <Link ref={vitrina} className="vitrina" href={`/producto/${p.slug}`} aria-label={`Ver ${p.nombre}`}>
        <Lamina p={p} mancha={`tarjeta-${lugar % 6}`} lugar={lugar} sizes="(max-width: 640px) 17vw, 8rem" />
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
