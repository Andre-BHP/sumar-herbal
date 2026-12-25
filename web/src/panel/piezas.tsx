/** Piezas que se pintan igual en el servidor y en el navegador. */
import type { ReactNode } from 'react'
import type { EstadoOrden } from '../comercio/tipos'
import { DEMO } from '../tienda/ruta'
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

/** Rama de pasiflora para cuando no hay nada que mostrar. */
export const Planta = () => (
  <svg className="planta" viewBox="0 0 160 150" aria-hidden="true">
    <path className="tallo" d="M80 148C78 118 84 96 80 66M80 112c-16-2-27-11-31-25M81 96c15-2 25-10 30-24M80 132c12 0 22-5 28-14" />
    <path className="hoja" d="M49 87c-17 1-28-8-33-23 17-3 30 5 33 23zM111 72c-2-17 5-29 21-36 6 16 0 29-21 36zM108 118c6-13 17-18 32-14-4 14-15 19-32 14zM80 112c-14 9-28 8-40-3 11-10 26-10 40 3z" />
    <path className="petalo" d="M80 40c-7-10-7-22 0-34 7 12 7 24 0 34zM80 40c-12-1-21-8-26-21 13 0 22 7 26 21zM80 40c12-1 21-8 26-21-13 0-22 7-26 21zM80 40c-10 7-21 7-33 0 11-8 23-8 33 0zM80 40c10 7 21 7 33 0-11-8-23-8-33 0zM80 40c-3 12-11 20-24 23 1-13 10-21 24-23zM80 40c3 12 11 20 24 23-1-13-10-21-24-23z" />
    <circle className="centro" cx="80" cy="40" r="7.5" />
  </svg>
)

export function Vacio({ titulo, children, accion }: { titulo: string; children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="vacio">
      <Planta />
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
export const Hueso = ({ filas = 5 }: { filas?: number }) => (
  <div className="huesos" role="status">
    <span className="oculto">Cargando</span>
    <i className="h-titulo" />
    {Array.from({ length: filas }, (_, k) => (
      <i key={k} className="h-fila" />
    ))}
  </div>
)
