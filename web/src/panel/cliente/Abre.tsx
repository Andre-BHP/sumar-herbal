'use client'
/** Espera Ctrl + K o el botón Buscar; el buscador se baja aparte, cuando la pantalla ya está lista. */
import { lazy, Suspense, useEffect, useState } from 'react'
import type { NombreIcono } from '../Icono'

export interface Accion {
  a: string
  texto: string
  icono: NombreIcono
  /** Otras palabras con que se puede buscar. */
  dice?: string
}
const trae = () => import('./Buscador').then((m) => ({ default: m.Buscador }))
const Buscador = lazy(trae)
export const abrirBuscador = () => dispatchEvent(new Event('sumar:buscar'))

export function Abre(p: { acciones: Accion[]; clientes: boolean }) {
  const [vez, setVez] = useState(0)
  useEffect(() => {
    const abre = () => {
      if (!document.querySelector('dialog[open]')) setVez((n) => n + 1)
    }
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        const puesto = document.querySelector<HTMLDialogElement>('.buscador[open]')
        if (puesto) puesto.close()
        else abre()
      }
    }
    addEventListener('sumar:buscar', abre)
    addEventListener('keydown', tecla)
    const reloj = setTimeout(() => void trae().catch(() => {}), 5000)
    return () => {
      clearTimeout(reloj)
      removeEventListener('sumar:buscar', abre)
      removeEventListener('keydown', tecla)
    }
  }, [])
  return vez > 0 ? (
    <Suspense fallback={null}>
      <Buscador {...p} vez={vez} />
    </Suspense>
  ) : null
}
