/** Piezas que se pintan igual en el servidor y en el navegador. */
import type { ReactNode } from 'react'
import type { EstadoOrden } from '../comercio/tipos'
import { DEMO } from '../tienda/ruta'
import { HojaVacia } from '@/sol/HojaPedido'
import '@/sol/hoja.css'
import { ESTADO, fecha, hace } from './formato'
import type { Articulo } from './tipos'

const PARED: Record<string, string> = { Microdosis: 'micro', Tinturas: 'tint', CBD: 'cbd', Aromaterapia: 'aroma', 'Cuidado personal': 'cuida' }
export const pared = (linea: string) => `p-${PARED[linea] ?? 'tint'}`

/** Miniatura a la medida en que se muestra. Anchos que ya conoce el optimizador de Next: 48, 64, 96, 128, 256. */
export const mini = (foto: string, w: 48 | 64 | 96 | 128 | 256) => (DEMO ? foto : `/_next/image?url=${encodeURIComponent(foto)}&w=${w}&q=75`)

/** Un frasco sobre la pared de su línea, como en la tienda. */
export function Frasco({ a, w = 48, alt = '' }: { a: Pick<Articulo, 'foto' | 'linea'>; w?: 48 | 64 | 96 | 128; alt?: string }) {
  return (
    <span className={`frasco ${pared(a.linea)}`}>
      {a.foto && <img src={mini(a.foto, w)} srcSet={`${mini(a.foto, w)} 1x, ${mini(a.foto, (w * 2) as 96)} 2x`} alt={alt} width={w} height={w * 1.25} loading="lazy" decoding="async" />}
    </span>
  )
}

/** Hasta tres frascos encimados; el resto se cuenta. */
export function Frascos({ de }: { de: Articulo[] }) {
  return (
    <span className="frascos" aria-hidden="true">
      {de.slice(0, 3).map((a) => (
        <Frasco key={a.id} a={a} />
      ))}
      {de.length > 3 && <span className="cuantos">+{de.length - 3}</span>}
    </span>
  )
}

export const Estado = ({ e }: { e: EstadoOrden }) => <span className={`estado e-${e}`}>{ESTADO[e]}</span>

export const Hace = ({ iso, ahora }: { iso: string; ahora: string }) => (
  <time dateTime={iso} title={fecha(iso)}>
    {hace(iso, ahora)}
  </time>
)

export function Vacio({ titulo, children, accion }: { titulo: string; children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="vacio">
      <HojaVacia />
      <h2>{titulo}</h2>
      <p>{children}</p>
      {accion}
    </div>
  )
}

export function SinPermiso() {
  return (
    <Vacio titulo="Esta parte no es de tu rol" accion={<a className="b linea" href="/panel">Volver a Hoy</a>}>
      Si la necesitas para tu trabajo, pídele a administración que cambie tu rol.
    </Vacio>
  )
}

/** Mientras llega el contenido: la misma forma, sin textos. */
export const Hueso = ({ titulo, filas = 5, forma = 'filas' }: { titulo?: string; filas?: number; forma?: 'filas' | 'vitrina' | 'ficha' }) => (
  <>
    {titulo ? (
      <header className="cabeza">
        <h1>{titulo}</h1>
      </header>
    ) : (
      <h1 className="oculto">Cargando</h1>
    )}
    <div className={`huesos de-${forma}`} role="status">
      {titulo ? <span className="oculto">Cargando</span> : <i className="h-titulo" />}
      {Array.from({ length: forma === 'vitrina' ? 10 : forma === 'ficha' ? 4 : filas }, (_, k) => (
        <i key={k} className="h-fila" />
      ))}
    </div>
  </>
)
