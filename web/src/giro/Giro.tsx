'use client'
/** El frasco que se toma con la mano: primero la imagen; al tocarla, el 3D entra en el mismo lugar. Sin 3D queda la imagen con acercamiento. */
import { useEffect, useRef, type CSSProperties } from 'react'
import { pub } from '@/tienda/ruta'
import { prepara } from './mano.js'

export function Giro({ slug, nombre, color, alt, style }: { slug: string; nombre: string; color: string; alt: string; style: CSSProperties }) {
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const g = prepara(caja.current!)
    return () => g.suelta()
  }, [slug])
  const u = pub(`/img/sol2/g/${slug}`)
  return (
    <div ref={caja} className="p giro" role="group" aria-label={`Frasco de ${nombre}. Gira con las flechas`} data-slug={slug} data-hoja={color} data-estado="cerrado" style={style}>
      <img className="giro-foto" draggable={false} src={`${u}.webp`} srcSet={`${u}.webp 820w, ${u}-g.webp 1300w`} sizes="(min-width: 56.25rem) 56vw, 115vw" width={820} height={1093} alt={alt} fetchPriority="high" />
      <button type="button" className="giro-abre">
        Gíralo
      </button>
      <div className="giro-mando" hidden>
        <button type="button" data-q="menos" aria-label="Alejar">
          <svg className="i" aria-hidden="true"><use href="#i-menos" /></svg>
        </button>
        <button type="button" data-q="mas" aria-label="Acercar">
          <svg className="i" aria-hidden="true"><use href="#i-mas" /></svg>
        </button>
        <button type="button" data-q="cierra">Cerrar</button>
      </div>
    </div>
  )
}
