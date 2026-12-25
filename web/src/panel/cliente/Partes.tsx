'use client'
/** Lo que comparten las listas: filtros, búsqueda, páginas y el aviso cuando la búsqueda falla. */
import Link from 'next/link'
import type { ReactNode } from 'react'
import { numero } from '../formato'
import { Icono } from '../Icono'
import { Vacio } from '../piezas'

export function Herramientas<F extends string>(p: {
  nombre: string
  filtros: { f: F; texto: string; cuenta?: number }[]
  actual: F
  ruta: (f: F) => string
  ir: (f: F, texto?: string) => void
  texto: string
  escribir: (q: string) => void
  busca: string
  ejemplo: string
  children?: ReactNode
}) {
  return (
    <div className="herramientas">
      <nav className="vistas" aria-label={p.nombre}>
        {p.filtros.map((x) => (
          <Link
            key={x.f}
            href={p.ruta(x.f)}
            aria-current={x.f === p.actual ? 'page' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return
              e.preventDefault()
              p.ir(x.f)
            }}
          >
            {x.texto} {x.cuenta !== undefined && <span>{numero(x.cuenta)}</span>}
          </Link>
        ))}
      </nav>
      <form
        role="search"
        className="busca"
        onSubmit={(e) => {
          e.preventDefault()
          p.ir(p.actual)
        }}
      >
        <Icono n="buscar" />
        {/* Sin `name`: aunque se envíe antes de que cargue el programa, lo escrito no llega a la dirección. */}
        <input type="search" value={p.texto} aria-label={p.busca} placeholder={p.ejemplo} autoComplete="off" enterKeyHint="search" maxLength={80} onChange={(e) => p.escribir(e.target.value)} />
      </form>
      {p.children}
    </div>
  )
}

export function Paginas({ pagina, paginas, total, filas, ir }: { pagina: number; paginas: number; total: number; filas: number; ir: (pagina: number) => void }) {
  if (paginas < 2) return null
  const desde = (pagina - 1) * 25 + 1
  return (
    <nav className="paginas" aria-label="Páginas">
      <button type="button" className="b linea" disabled={pagina === 1} onClick={() => ir(pagina - 1)}>
        <Icono n="atras" /> Anteriores
      </button>
      <span>
        {numero(desde)} a {numero(desde + filas - 1)} de {numero(total)}
      </span>
      <button type="button" className="b linea" disabled={pagina === paginas} onClick={() => ir(pagina + 1)}>
        Siguientes <Icono n="adelante" />
      </button>
    </nav>
  )
}

export const NoSePudo = ({ mal, otra }: { mal: string; otra: () => void }) => (
  <Vacio titulo="No se pudo buscar" accion={<button type="button" className="b linea" onClick={otra}>Reintentar</button>}>
    {mal === 'No hay conexión' ? 'No hay conexión. Lo que escribiste sigue ahí.' : mal}
  </Vacio>
)
