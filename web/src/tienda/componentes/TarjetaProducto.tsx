'use client'
/** Un producto en el muro de impresiones: su hoja, su nombre, su precio y agregarlo sin salir de ahí. */
import Link from 'next/link'
import { useRef, type CSSProperties, type RefObject } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { Impresion } from '@/sol/Impresion'
import { sitio } from '@/sol/lineas'
import { frasco, tinte, vuela } from '@/sol/vestir'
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
            vuela(origen?.current?.querySelector('img'), r?.src)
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

/** Un producto en el muro. `turno`: su lugar en la lista; con `fijo` usa su sitio diseñado y sin él fluye con sus vecinos. */
export function TarjetaProducto({ p, turno, fijo }: { p: ProductoVista; turno: number; fijo: boolean }) {
  const vitrina = useRef<HTMLAnchorElement>(null)
  const lleva = useCarrito().lineas.some((l) => l.productoId === p.id)
  const [[dc, ds, dt, dz], [mc, ms, mt, mz]] = sitio(p.slug, turno)
  // «Microdosis» y «Aromazen» ya lo dice la línea: el nombre propio va grande y nunca se parte una palabra (--l, la más larga).
  const [, antes, nombre] = p.nombre.match(/^(Microdosis|Aromazen|Cannabidiol)? ?(.+)$/i)!
  const l = Math.max(4, ...nombre.split(/[ -]/).map((x) => x.length))
  const v = { '--l': l, '--dc': dc, '--ds': ds, '--dt': dt, '--dz': dz, '--mc': mc, '--ms': ms, '--mt': mt, '--mz': mz, '--g': `${(turno % 3) - 1}deg` }
  return (
    <article className={`pieza ${tinte(p.linea)}`} data-slug={p.slug} data-lleva={lleva || undefined} data-agotado={!p.disponible || undefined} data-di={dc === 1 || undefined} data-mi={mc === 1 || undefined} style={v as CSSProperties}>
      <Link ref={vitrina} className="vitrina" href={`/producto/${p.slug}`} aria-label={`Ver ${p.nombre}`} tabIndex={-1}>
        <Impresion slug={p.slug} foto={p.foto} pronto={fijo && turno === 0} sizes={`(min-width: 56.25rem) ${Math.round(ds / 0.72)}vw, ${Math.round(ms / 0.39)}vw`} agotado={!p.disponible} />
      </Link>
      <h3>
<Link href={`/producto/${p.slug}`}>{antes && !fijo && <><small>{antes}</small> </>}{nombre}</Link>
      </h3>
      <p className="senas">
        <b>{pesos(p.precioCentavos)}</b> {p.objetivo && <span>{p.objetivo}</span>}
      </p>
      <Agregador p={p} origen={vitrina} />
    </article>
  )
}
