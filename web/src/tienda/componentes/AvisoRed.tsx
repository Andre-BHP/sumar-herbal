'use client'
import { useEffect, useState } from 'react'

/** Aviso sin internet. La bolsa vive en el teléfono (carrito.tsx), así que lo que lleva sigue ahí. */
export function AvisoRed() {
  const [sin, setSin] = useState(false)
  useEffect(() => {
    const mira = () => setSin(!navigator.onLine)
    mira()
    addEventListener('online', mira)
    addEventListener('offline', mira)
    return () => {
      removeEventListener('online', mira)
      removeEventListener('offline', mira)
    }
  }, [])
  return (
    <div role="status" className={sin ? 'sin-red' : 'oculto'}>
      {sin && 'Sin internet. Lo que llevas en la bolsa sigue guardado.'}
    </div>
  )
}
