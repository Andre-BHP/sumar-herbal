/** La impresión de un producto: su planta, su pigmento y su frasco en un solo papel (muestras/sol2/impresiones.py). */
import type { CSSProperties } from 'react'
import { pub } from '@/tienda/ruta'
import DATOS from './impresiones.json'

const D = DATOS as Record<string, number[]>
export const hayImpresion = (slug: string, foto?: string | null) => slug in D && !foto?.includes('/foto-panel-')

/** Agotado: queda la huella del frasco, sin el frasco. Sin impresión propia, o con una foto nueva puesta en el panel, va la foto sobre una hoja del pigmento de su línea. */
export function Impresion({ slug, foto, sizes, pronto = false, agotado = false }: { slug: string; foto?: { media: string } | null; sizes: string; pronto?: boolean; agotado?: boolean }) {
  if (!hayImpresion(slug, foto?.media))
    return (
      <span className="impresion sin-hoja">
        {foto && <img src={foto.media} alt="" loading={pronto ? 'eager' : 'lazy'} decoding="async" />}
      </span>
    )
  const [w, h, g] = D[slug], u = pub(`/img/sol2/i/${slug}`)
  return (
    <span className="impresion" style={{ '--r': `${w} / ${h}` } as CSSProperties}>
      <img src={`${u}${agotado ? '-s' : ''}.webp`} srcSet={agotado ? undefined : `${u}.webp ${w}w, ${w < 340 && g > 420 ? `${u}-m.webp 352w, ` : ''}${u}-g.webp ${g}w`} sizes={sizes} width={w} height={h} alt="" loading={pronto ? 'eager' : 'lazy'} fetchPriority={pronto ? 'high' : undefined} decoding="async" />
    </span>
  )
}
