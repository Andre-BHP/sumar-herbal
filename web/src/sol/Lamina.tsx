/** Un frasco sobre su mancha de pigmento, con la planta y la huella que deja el sol. Sin estado: sirve en servidor y cliente. */
import type { ProductoVista } from '@/servicios/catalogo'
import { frasco, planta, sol, variables } from './vestir'

type P = Pick<ProductoVista, 'slug' | 'nombre' | 'linea' | 'foto'>

export function Lamina({ p, mancha, manchaM, alt = '', sizes, lugar = 0 }: { p: P; mancha: string; manchaM?: string; alt?: string; sizes: string; lugar?: number }) {
  const f = frasco(p.slug, p.foto?.chica)
  const pl = planta(p.linea, p.slug)
  const v: Record<string, string> = { '--id': sol(mancha), '--im': sol(manchaM ?? mancha) }
  if (pl) v['--pl'] = pl
  if (f) v['--fr'] = `url("${f.src}")`
  // Siempre `lazy`: con otra cosa, React anuncia la foto grande de cada ficha al preparar sus enlaces y el catálogo baja 13 de más.
  const img = { loading: 'lazy', decoding: 'async' } as const
  return (
    <span className="lamina" data-lugar={lugar % 6} style={variables(v)}>
      <i className="mancha" />
      {pl && <i className="planta" />}
      {f ? (
        <span className="frasco">
          <i className="huella" />
          <img src={f.src} srcSet={f.srcSet} sizes={sizes} alt={alt} width={f.w} height={f.h} {...img} />
        </span>
      ) : p.foto ? (
        <span className="frasco">
          <img className="foto-plana" src={p.foto.media || p.foto.url} alt={alt} {...img} />
        </span>
      ) : null}
    </span>
  )
}
