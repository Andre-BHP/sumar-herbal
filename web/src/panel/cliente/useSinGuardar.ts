'use client'
import { useEffect, useRef, useState } from 'react'

/** Mientras haya cambios sin guardar, salir de la pantalla pregunta primero. Devuelve a dónde se quería ir. */
export function useSinGuardar(sucio: boolean) {
  const [destino, setDestino] = useState<HTMLAnchorElement | null>(null)
  const pasa = useRef(false)
  useEffect(() => {
    if (!sucio) return
    const cierra = (e: BeforeUnloadEvent) => {
      if (!pasa.current) e.preventDefault()
    }
    const toca = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null
      if (!a || pasa.current || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || a.getAttribute('href')!.startsWith('#')) return
      e.preventDefault()
      e.stopPropagation()
      setDestino(a)
    }
    addEventListener('beforeunload', cierra)
    document.addEventListener('click', toca, true)
    return () => {
      removeEventListener('beforeunload', cierra)
      document.removeEventListener('click', toca, true)
    }
  }, [sucio])
  return {
    destino,
    quedarse: () => setDestino(null),
    seguir: () => {
      pasa.current = true
      const a = destino
      setDestino(null)
      a?.click()
    },
  }
}
