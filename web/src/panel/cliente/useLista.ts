'use client'
/**
 * Listas con filtro, páginas y búsqueda. Filtro y página van en la dirección; lo que se busca no, porque son nombres
 * y teléfonos: viaja por POST y se guarda en esta entrada del historial para que «Atrás» lo encuentre.
 */
import { useRouter } from 'next/navigation'
import { startTransition, useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { pedir } from '../api'
import { useVivo } from './Vivo'

interface Guardado<F> {
  api: string
  filtro: F
  q: string
  pagina: number
}
const leer = <F,>(api: string): Guardado<F> | null => {
  const g = history.state?.sumarBusca as Guardado<F> | undefined
  return g?.api === api ? g : null
}
const guardar = (g: unknown) => history.replaceState({ ...history.state, sumarBusca: g }, '')

export function useLista<F extends string, D extends { pagina: number }>(op: { d: D; filtro: F; api: string; campo: string; ruta: (f: F, pagina: number) => string }) {
  const { api, campo, ruta } = op
  const router = useRouter()
  const { hacer } = useVivo()
  const [navega, empieza] = useTransition()
  const [filtro, setFiltro] = useState(op.filtro)
  const [texto, setTexto] = useState('')
  const [hallado, setHallado] = useState<D | null>(null)
  const [busca, setBusca] = useState(false)
  const [mal, setMal] = useState('')
  const turno = useRef(0)
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined)
  const ultima = useRef<Guardado<F> | null>(null)

  const buscar = useCallback(
    async (f: F, q: string, pagina: number) => {
      const t = ++turno.current
      ultima.current = { api, filtro: f, q, pagina }
      guardar(ultima.current)
      setBusca(true)
      setMal('')
      try {
        const r = await hacer(() => pedir<D>(api, { [campo]: f, q, pagina }))
        if (t === turno.current) startTransition(() => setHallado(r))
      } catch (e) {
        if (t === turno.current) setMal((e as Error).message)
      } finally {
        if (t === turno.current) setBusca(false)
      }
    },
    [api, campo, hacer],
  )
  const ir = (f: F, escrito = texto, pagina = 1) => {
    clearTimeout(reloj.current)
    const q = escrito.trim()
    setFiltro(f)
    if (pagina !== 1) scrollTo({ top: 0 })
    if (q) return void buscar(f, q, pagina)
    turno.current++
    ultima.current = null
    guardar(undefined)
    setBusca(false)
    setMal('')
    setHallado(null)
    empieza(() => router.push(ruta(f, pagina), { scroll: false }))
  }
  const escribir = (q: string) => {
    setTexto(q)
    clearTimeout(reloj.current)
    reloj.current = setTimeout(() => q.trim() !== (ultima.current?.q ?? '') && ir(filtro, q), 260)
  }

  // Al llegar, y con Atrás y Adelante: la pantalla sigue a la dirección y recupera la búsqueda de esa entrada.
  useEffect(() => {
    const g = leer<F>(api)
    setFiltro(g?.filtro ?? op.filtro)
    if (g) {
      setTexto(g.q)
      void buscar(g.filtro, g.q, g.pagina)
    } else if (ultima.current) {
      ultima.current = null
      setTexto('')
      setHallado(null)
    }
  }, [api, buscar, op.filtro, op.d.pagina])
  // Si el servidor trae algo nuevo (un cambio de estado), la búsqueda abierta también se pone al día.
  const primero = useRef(op.d)
  useEffect(() => {
    if (primero.current === op.d) return
    primero.current = op.d
    const u = ultima.current
    if (u) void buscar(u.filtro, u.q, u.pagina)
  }, [op.d, buscar])
  useEffect(() => () => clearTimeout(reloj.current), [])

  return { d: hallado ?? op.d, q: hallado ? (ultima.current?.q ?? '') : '', filtro, texto, escribir, ir, espera: navega || busca, mal, reintentar: () => ultima.current && void buscar(ultima.current.filtro, ultima.current.q, ultima.current.pagina) }
}
