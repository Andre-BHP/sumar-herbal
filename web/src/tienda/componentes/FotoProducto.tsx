import type { CSSProperties } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import s from './FotoProducto.module.css'

/** Foto 4:5 con los tamaños que genera Payload (360, 720 y 1080 en WebP). */
export function FotoProducto({
  foto,
  alt,
  sizes = '(min-width: 1024px) 300px, (min-width: 720px) 30vw, 46vw',
  prioridad = false,
  estilo,
}: {
  foto: ProductoVista['foto']
  alt: string
  sizes?: string
  prioridad?: boolean
  estilo?: CSSProperties
}) {
  if (!foto) {
    return (
      <div className={s.raiz} style={estilo}>
        <div className={s.sinFoto} role="img" aria-label={alt}>
          <span>Foto en camino</span>
        </div>
      </div>
    )
  }
  const srcSet = [
    foto.chica && `${foto.chica} 360w`,
    foto.media && `${foto.media} 720w`,
    foto.grande && `${foto.grande} 1080w`,
  ]
    .filter(Boolean)
    .join(', ')
  return (
    <div className={s.raiz} style={estilo}>
      <img
        src={foto.media || foto.url}
        srcSet={srcSet || undefined}
        sizes={sizes}
        alt={alt}
        width={1200}
        height={1500}
        loading={prioridad ? 'eager' : 'lazy'}
        fetchPriority={prioridad ? 'high' : undefined}
        decoding="async"
      />
    </div>
  )
}
