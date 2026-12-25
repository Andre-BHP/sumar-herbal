'use client'
import { useEffect, useRef, type ReactNode } from 'react'

/** Diálogo del navegador: atrapa el foco, Esc cierra y devuelve el foco a donde estaba. */
export function Dialogo({ titulo, children, alCerrar }: { titulo: string; children: ReactNode; alCerrar?: () => void }) {
  const d = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const n = d.current!
    const antes = document.activeElement as HTMLElement | null
    if (!n.open) n.showModal()
    return () => {
      n.close()
      antes?.focus?.()
    }
  }, [])
  return (
    <dialog
      ref={d}
      className="dialogo"
      aria-labelledby="dialogo-titulo"
      onCancel={(e) => {
        e.preventDefault()
        alCerrar?.()
      }}
      onClick={(e) => e.target === d.current && alCerrar?.()}
    >
      <div className="dialogo-dentro">
        <h2 id="dialogo-titulo">{titulo}</h2>
        {children}
      </div>
    </dialog>
  )
}
