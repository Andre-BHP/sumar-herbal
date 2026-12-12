'use client'
/**
 * Tema claro, oscuro o como el equipo, con la gota de tintura de la muestra D (src/patio/tema.js).
 * Un solo controlador para toda la tienda; la escena 3D escucha el evento «tema» del documento.
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { crearTema } from '@/patio/tema.js'

type Eleccion = 'claro' | 'oscuro' | 'sistema'
interface Ctx {
  oscuro: boolean
  eleccion: Eleccion
  poner: (e: Eleccion, desde?: HTMLElement | null) => void
  alternar: (desde?: HTMLElement | null) => void
}
const Contexto = createContext<Ctx | null>(null)
const centro = (b?: HTMLElement | null) => {
  if (!b) return undefined
  const r = b.getBoundingClientRect()
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
}

export function TemaProvider({ children }: { children: ReactNode }) {
  const t = useRef<ReturnType<typeof crearTema> | null>(null)
  const [estado, setEstado] = useState<{ oscuro: boolean; eleccion: Eleccion }>({
    oscuro: false,
    eleccion: 'sistema',
  })
  useEffect(() => {
    t.current = crearTema((oscuro: boolean, eleccion: Eleccion) => {
      setEstado({ oscuro, eleccion })
      document.dispatchEvent(new Event('tema'))
    })
  }, [])
  const valor: Ctx = {
    ...estado,
    poner: (e, desde) => t.current?.poner(e, centro(desde)),
    alternar: (desde) => t.current?.alternar(centro(desde)),
  }
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useTema(): Ctx {
  const c = useContext(Contexto)
  if (!c) throw new Error('useTema fuera de TemaProvider')
  return c
}

/** El gotero de la barra. */
export function BotonTema() {
  const t = useTema()
  return (
    <button
      type="button"
      className="tema-boton"
      data-tema
      aria-label={t.oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      onClick={(e) => t.alternar(e.currentTarget)}
    >
      <svg className="i" aria-hidden="true">
        <use href="#i-gotero" />
      </svg>
    </button>
  )
}

/** Interruptor de tres del pie (dis-140). */
export function Temas() {
  const t = useTema()
  const opciones: [Eleccion, string][] = [
    ['claro', 'Claro'],
    ['oscuro', 'Oscuro'],
    ['sistema', 'Auto'],
  ]
  const mover = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const d = (
      { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>
    )[e.key]
    if (!d) return
    e.preventDefault()
    const i = opciones.findIndex(([v]) => v === t.eleccion)
    const [v] = opciones[(i + d + 3) % 3]
    const b = e.currentTarget.querySelector<HTMLButtonElement>(`[data-t="${v}"]`)
    b?.focus()
    t.poner(v, b)
  }
  return (
    <div
      className="temas"
      role="radiogroup"
      aria-label="Tema de la página"
      data-v={t.eleccion}
      onKeyDown={mover}
    >
      <span className="pulgar" aria-hidden="true" />
      {opciones.map(([v, texto]) => (
        <button
          key={v}
          type="button"
          role="radio"
          data-t={v}
          aria-checked={t.eleccion === v}
          tabIndex={t.eleccion === v ? 0 : -1}
          aria-label={v === 'sistema' ? 'Auto, como el equipo' : undefined}
          title={v === 'sistema' ? 'Como el equipo' : undefined}
          onClick={(e) => t.poner(v, e.currentTarget)}
        >
          {texto}
        </button>
      ))}
    </div>
  )
}
