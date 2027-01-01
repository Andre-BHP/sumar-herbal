'use client'
/**
 * Lo que está vivo en todo el panel: cambios con deshacer, sesión que se cierra a media tarea y aviso sin conexión.
 * Un cambio de estado manda correo al cliente, así que no sale hasta que pasan unos segundos sin «Deshacer».
 */
import { useRouter } from 'next/navigation'
import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { EstadoOrden } from '@/comercio/tipos'
import { Fallo, pedir, renovar } from '../api'
import { ESTADO } from '../formato'
import { Icono } from '../Icono'
import { HojaVacia } from '@/sol/HojaPedido'
import type { FilaPedido } from '../tipos'

const Acceso = lazy(() => import('./Acceso'))

const ESPERA = 8000
export interface Envio {
  paqueteria?: string
  guia?: string
  nota?: string
}
type Mueve = Pick<FilaPedido, 'id' | 'folio' | 'estado'>
interface Tarea extends Envio {
  clave: number
  /** Otro cambio del mismo pedido que sale antes que este. */
  antes?: Promise<unknown>
  pedidos: Mueve[]
  a: EstadoOrden
}
interface Aviso {
  clave: number
  texto: string
  mal?: boolean
  boton?: { texto: string; al: () => void }
}
interface Respuesta {
  hechos: number[]
  movidos: { id: number; folio: string; estado: EstadoOrden }[]
}
interface Ctx {
  /** Pasa pedidos a otro estado; se ve de inmediato y se puede deshacer unos segundos. */
  cambiar: (pedidos: Mueve[], a: EstadoOrden, datos?: Envio) => void
  /** Lo mismo sin espera, para lo que ya se confirmó en un diálogo. */
  cambiarYa: (pedidos: Mueve[], a: EstadoOrden, datos?: Envio) => Promise<boolean>
  /** El estado como se ve ahora, con los cambios que aún no se guardan. */
  ver: (p: Pick<FilaPedido, 'id' | 'estado'>) => EstadoOrden
  avisar: (texto: string, mal?: boolean, boton?: { texto: string; al: () => void }) => void
  /** Corre una petición; si la sesión se cerró, pide entrar y la repite. */
  hacer: <T>(fn: () => Promise<T>) => Promise<T>
}
/** Lo que se enseña de cada pedido mientras el servidor sigue en alguno de los estados de `desde`. */
type Vistos = Record<number, { desde: EstadoOrden[]; a: EstadoOrden }>
const seVe = (v: Vistos, p: Pick<FilaPedido, 'id' | 'estado'>) => (v[p.id]?.desde.includes(p.estado) ? v[p.id].a : p.estado)

const Contexto = createContext<Ctx | null>(null)
export function useVivo(): Ctx {
  const c = useContext(Contexto)
  if (!c) throw new Error('useVivo fuera de Vivo')
  return c
}

let serie = 0

export function Vivo({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [vistos, setVistos] = useState<Vistos>({})
  const [avisos, setAvisos] = useState<Aviso[]>([])
  const [red, setRed] = useState(true)
  const [cerrada, setCerrada] = useState(false)
  const espera = useRef(new Map<number, { tarea: Tarea; reloj: ReturnType<typeof setTimeout> }>())
  const alEntrar = useRef<(() => void)[]>([])

  const quitar = useCallback((clave: number) => setAvisos((l) => l.filter((x) => x.clave !== clave)), [])
  const mostrar = useCallback(
    (a: Omit<Aviso, 'clave'>, clave = ++serie, dura = a.mal ? 12_000 : 5000) => {
      setAvisos((l) => [...l.filter((x) => x.clave !== clave), { ...a, clave }].slice(-3))
      if (dura) setTimeout(() => quitar(clave), dura)
      return clave
    },
    [quitar],
  )
  const devolver = useCallback((p: Mueve[]) => setVistos((v) => Object.fromEntries(Object.entries(v).filter(([id]) => !p.some((x) => x.id === Number(id))))), [])

  /** Si la sesión ya se cerró, pide entrar encima de la pantalla y sigue donde iba. */
  const conSesion = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn()
    } catch (e) {
      if (!(e instanceof Fallo) || e.estado !== 401) throw e
      setCerrada(true)
      await new Promise<void>((k) => alEntrar.current.push(k))
      return fn()
    }
  }, [])

  const marcar = useCallback(
    (pedidos: Mueve[], a: EstadoOrden) => setVistos((v) => ({ ...v, ...Object.fromEntries(pedidos.map((p) => [p.id, { desde: [...new Set([...(v[p.id]?.desde ?? []), p.estado])], a }])) })),
    [],
  )
  const otraVez = useRef<(t: Tarea) => void>(() => {})
  const mandar = useCallback(
    async (t: Tarea, keepalive = false): Promise<boolean> => {
      await t.antes
      const cuerpo = { cambios: t.pedidos.map((p) => ({ id: p.id, de: p.estado })), a: t.a, paqueteria: t.paqueteria, guia: t.guia, nota: t.nota }
      try {
        const r = await conSesion(() => pedir<Respuesta>('/api/panel/pedidos/estado', cuerpo, { keepalive }))
        if (r.movidos.length) {
          devolver(t.pedidos.filter((p) => r.movidos.some((m) => m.id === p.id)))
          const m = r.movidos[0]
          mostrar({ texto: r.movidos.length === 1 ? `Alguien más ya pasó ${m.folio} a ${ESTADO[m.estado]}. No se cambió nada.` : `${r.movidos.length} pedidos ya habían cambiado y se dejaron como estaban.`, mal: true })
        }
        router.refresh()
        return !r.movidos.length
      } catch (e) {
        devolver(t.pedidos)
        const f = e as Fallo
        const quien = t.pedidos.length === 1 ? t.pedidos[0].folio : `${t.pedidos.length} pedidos`
        mostrar({
          texto: f.estado === 0 ? `Sin conexión: ${quien} se quedó como estaba.` : `${quien} se quedó como estaba. ${f.message}`,
          mal: true,
          boton: f.estado === 0 || f.estado >= 500 ? { texto: 'Reintentar', al: () => otraVez.current(t) } : undefined,
        })
        if (f.estado !== 0) router.refresh()
        return false
      }
    },
    [conSesion, devolver, mostrar, router],
  )
  useEffect(() => {
    otraVez.current = (t) => {
      marcar(t.pedidos, t.a)
      void mandar(t)
    }
  }, [mandar, marcar])

  /** Saca ya lo que esperaba de estos pedidos: un cambio nuevo confirma el anterior. */
  const sacar = useCallback(
    (ids: number[], keepalive = false) => {
      const l: Promise<unknown>[] = []
      for (const [k, { tarea, reloj }] of espera.current) {
        if (ids.length && !tarea.pedidos.some((p) => ids.includes(p.id))) continue
        clearTimeout(reloj)
        espera.current.delete(k)
        quitar(k)
        l.push(mandar(tarea, keepalive))
      }
      return l.length ? Promise.all(l) : undefined
    },
    [mandar, quitar],
  )
  const cambiar = useCallback(
    (pedidos: Mueve[], a: EstadoOrden, datos: Envio = {}) => {
      if (!pedidos.length) return
      const antes = sacar(pedidos.map((p) => p.id))
      const previos = pedidos.map((p) => [p, vistos[p.id]] as const)
      // En el servidor estará en el estado que se ve, aunque la pantalla todavía no se haya vuelto a leer.
      const t: Tarea = { clave: ++serie, pedidos: pedidos.map((p) => ({ ...p, estado: seVe(vistos, p) })), a, ...datos, antes }
      marcar(pedidos, a)
      marcar(t.pedidos, a)
      const texto = pedidos.length === 1 ? `${pedidos[0].folio} pasó a ${ESTADO[a]}` : `${pedidos.length} pedidos pasaron a ${ESTADO[a]}`
      const reloj = setTimeout(() => {
        espera.current.delete(t.clave)
        void mandar(t)
      }, ESPERA)
      espera.current.set(t.clave, { tarea: t, reloj })
      const deshacer = () => {
        clearTimeout(reloj)
        espera.current.delete(t.clave)
        setVistos((v) => {
          const n = { ...v }
          for (const [p, antes] of previos) if (antes) n[p.id] = antes; else delete n[p.id]
          return n
        })
        quitar(t.clave)
      }
      mostrar({ texto, boton: { texto: 'Deshacer', al: deshacer } }, t.clave, ESPERA)
    },
    [mandar, marcar, mostrar, quitar, sacar, vistos],
  )
  const cambiarYa = useCallback((pedidos: Mueve[], a: EstadoOrden, datos: Envio = {}) => mandar({ clave: ++serie, pedidos: pedidos.map((p) => ({ ...p, estado: seVe(vistos, p) })), a, ...datos, antes: sacar(pedidos.map((p) => p.id)) }), [mandar, sacar, vistos])

  // Si se cierra la pestaña o se bloquea el teléfono, lo que esperaba sale en ese momento.
  useEffect(() => {
    const sale = () => {
      if (document.visibilityState === 'hidden') void sacar([], true)
    }
    document.addEventListener('visibilitychange', sale)
    return () => document.removeEventListener('visibilitychange', sale)
  }, [sacar])

  // La sesión dura 8 horas y se renueva mientras el panel se usa.
  useEffect(() => {
    let ultima = Date.now()
    const f = () => {
      if (document.visibilityState === 'hidden' || Date.now() - ultima < 30 * 60_000) return
      ultima = Date.now()
      renovar().catch(() => {})
    }
    const r = setInterval(f, 60_000)
    document.addEventListener('visibilitychange', f)
    return () => {
      clearInterval(r)
      document.removeEventListener('visibilitychange', f)
    }
  }, [])

  useEffect(() => {
    const f = () => setRed(navigator.onLine)
    f()
    addEventListener('online', f)
    addEventListener('offline', f)
    return () => {
      removeEventListener('online', f)
      removeEventListener('offline', f)
    }
  }, [])

  const valor = useMemo<Ctx>(
    () => ({
      cambiar,
      cambiarYa,
      ver: (p) => seVe(vistos, p),
      avisar: (texto, mal, boton) => void mostrar({ texto, mal, boton }, undefined, boton && !mal ? ESPERA : undefined),
      hacer: conSesion,
    }),
    [cambiar, cambiarYa, conSesion, vistos, mostrar],
  )

  return (
    <Contexto.Provider value={valor}>
      {!red && (
        <p className="sinred" role="status">
          <Icono n="sinred" /> Sin conexión. Lo que ves puede no ser lo último.
        </p>
      )}
      {children}
      <div className="avisos" role="status" aria-live="polite">
        {avisos.map((a) => (
          <div key={a.clave} className={a.mal ? 'aviso mal' : 'aviso'}>
            {a.mal && <Icono n="aviso" />}
            <span>{a.texto}</span>
            {a.boton && (
              <button type="button" onClick={() => { quitar(a.clave); a.boton!.al() }}>
                {a.boton.texto}
              </button>
            )}
          </div>
        ))}
      </div>
      {cerrada && (
        <Suspense fallback={null}>
          <Acceso
            alEntrar={() => {
              setCerrada(false)
              alEntrar.current.splice(0).forEach((k) => k())
            }}
          />
        </Suspense>
      )}
    </Contexto.Provider>
  )
}

/**
 * No pinta nada. Las pantallas esperan a revisar la sesión, y para entonces Next ya mandó la cabecera sin nombrar los archivos de esta
 * parte: el navegador los pedía hasta que React arrancaba, 2 s después. Un componente del mismo archivo, puesto antes de la espera, los
 * nombra desde el principio. No lleva datos: sin sesión sigue sin verse nada del panel. Cada pantalla tiene el suyo.
 */
export const Anuncia = () => null

/** Lo que se ve si una pantalla falla (error.tsx). */
export function NoCargo({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="vacio" role="alert">
      <HojaVacia />
      <h1>Esta pantalla no cargó</h1>
      <p>Puede ser la conexión o que el servidor esté reiniciando. Tus pedidos están guardados.</p>
      <button type="button" className="b principal" onClick={() => { reset(); location.reload() }}>
        Volver a intentar
      </button>
    </div>
  )
}
