'use client'
/** Carrito en el navegador. Los precios aquí solo son para mostrar: el servidor recalcula todo. */
import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'

export interface LineaCarrito {
  productoId: number
  slug: string
  nombre: string
  foto: string | null
  precioCentavos: number
  cantidad: number
  stock: number
}

const CLAVE = 'sumar.carrito.v2'
const MAX = 20

/** Lo mínimo para agregar: sirve tanto la vista del catálogo como los datos del patio. */
export type Agregable = Pick<ProductoVista, 'id' | 'slug' | 'nombre' | 'precioCentavos' | 'stock'> & { foto?: { chica: string } | null }

interface Ctx {
  lineas: LineaCarrito[]
  piezas: number
  subtotal: number
  abierto: boolean
  abrir: (v: boolean) => void
  agregar: (p: Agregable, cantidad?: number) => void
  cambiar: (id: number, cantidad: number) => void
  quitar: (id: number) => void
  vaciar: () => void
  paraApi: () => { productoId: number; cantidad: number }[]
}

const Contexto = createContext<Ctx | null>(null)

export function CarritoProvider({ children }: { children: ReactNode }) {
  const [lineas, setLineas] = useState<LineaCarrito[]>([])
  const [abierto, ponAbierto] = useState(false)
  // El toque contesta en el cuadro siguiente y la bolsa se arma después; cerrar es inmediato.
  const abrir = useCallback((v: boolean) => (v ? requestAnimationFrame(() => setTimeout(() => startTransition(() => ponAbierto(true)))) : ponAbierto(false)), [])
  const [listo, setListo] = useState(false)

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE) ?? '[]')
      if (Array.isArray(d)) setLineas(d.filter((l) => typeof l?.productoId === 'number'))
    } catch {
      /* sin almacenamiento */
    }
    setListo(true)
  }, [])

  useEffect(() => {
    if (!listo) return
    try {
      localStorage.setItem(CLAVE, JSON.stringify(lineas))
    } catch {
      /* lleno o bloqueado */
    }
  }, [lineas, listo])

  const agregar = useCallback((p: Agregable, cantidad = 1) => {
    const limite = Math.min(MAX, p.stock)
    setLineas((ls) => {
      const i = ls.findIndex((l) => l.productoId === p.id)
      if (i === -1) {
        return [...ls, { productoId: p.id, slug: p.slug, nombre: p.nombre, foto: p.foto?.chica ?? null, precioCentavos: p.precioCentavos, cantidad: Math.min(cantidad, limite), stock: p.stock }]
      }
      const copia = [...ls]
      copia[i] = { ...copia[i], cantidad: Math.min(copia[i].cantidad + cantidad, limite), stock: p.stock, precioCentavos: p.precioCentavos }
      return copia
    })
  }, [])

  const quitar = useCallback((id: number) => setLineas((ls) => ls.filter((l) => l.productoId !== id)), [])
  const cambiar = useCallback(
    (id: number, cantidad: number) =>
      cantidad <= 0 ? quitar(id) : setLineas((ls) => ls.map((l) => (l.productoId === id ? { ...l, cantidad: Math.min(cantidad, MAX, l.stock || MAX) } : l))),
    [quitar],
  )

  const valor = useMemo<Ctx>(
    () => ({
      lineas,
      piezas: lineas.reduce((n, l) => n + l.cantidad, 0),
      subtotal: lineas.reduce((n, l) => n + l.cantidad * l.precioCentavos, 0),
      abierto,
      abrir,
      agregar,
      cambiar,
      quitar,
      vaciar: () => setLineas([]),
      paraApi: () => lineas.map((l) => ({ productoId: l.productoId, cantidad: l.cantidad })),
    }),
    [lineas, abierto, abrir, agregar, cambiar, quitar],
  )
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useCarrito(): Ctx {
  const c = useContext(Contexto)
  if (!c) throw new Error('useCarrito fuera de CarritoProvider')
  return c
}
