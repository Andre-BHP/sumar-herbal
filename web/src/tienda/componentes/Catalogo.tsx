'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { coincide } from '../busqueda'
import { LINEAS, pesos } from '../datos'
import { TarjetaProducto } from './TarjetaProducto'
import s from './Catalogo.module.css'

type Orden = 'destacados' | 'precio-asc' | 'precio-desc' | 'nombre'

export function Catalogo({ productos }: { productos: ProductoVista[] }) {
  const params = useSearchParams()
  const router = useRouter()
  const ruta = usePathname()
  const linea = params.get('linea')
  const [q, setQ] = useState('')
  const [servidor, setServidor] = useState<Set<number> | null>(null)
  const [objetivo, setObjetivo] = useState<string | null>(null)
  const [precioMax, setPrecioMax] = useState<number | null>(null)
  const [orden, setOrden] = useState<Orden>('destacados')
  const [modo, setModo] = useState<'cuadricula' | 'lista'>('cuadricula')
  const [filtros, setFiltros] = useState(false)

  useEffect(() => {
    try {
      const m = localStorage.getItem('sumar.vista')
      if (m === 'lista' || m === 'cuadricula') setModo(m)
    } catch {
      /* sin almacenamiento */
    }
  }, [])

  // Búsqueda tolerante en el servidor (pg_trgm) para errores de dedo; la local responde al instante.
  useEffect(() => {
    const t = q.trim()
    if (t.length < 3) return setServidor(null)
    const c = new AbortController()
    const id = setTimeout(() => {
      fetch(`/api/tienda/buscar?q=${encodeURIComponent(t)}`, { signal: c.signal })
        .then((r) => (r.ok ? r.json() : { ids: [] }))
        .then((d: { ids: number[] }) => setServidor(new Set(d.ids)))
        .catch(() => {})
    }, 220)
    return () => {
      clearTimeout(id)
      c.abort()
    }
  }, [q])

  const conteo = useMemo(() => {
    const c: Record<string, number> = {}
    for (const p of productos) c[p.linea] = (c[p.linea] ?? 0) + 1
    return c
  }, [productos])
  const objetivos = useMemo(() => [...new Set(productos.map((p) => p.objetivo).filter(Boolean))].sort(), [productos])
  const precios = productos.map((p) => p.precioCentavos)
  const minPrecio = Math.floor(Math.min(...precios, 10000) / 1000) * 1000
  const maxPrecio = Math.ceil(Math.max(...precios, 10000) / 1000) * 1000

  const filtrados = useMemo(() => {
    const lista = productos.filter(
      (p) =>
        (!linea || p.linea === linea) &&
        (!objetivo || p.objetivo === objetivo) &&
        (precioMax == null || p.precioCentavos <= precioMax) &&
        (coincide(q, `${p.nombre} ${p.linea} ${p.objetivo} ${p.descripcion}`) || !!servidor?.has(p.id)),
    )
    const copia = [...lista]
    if (orden === 'precio-asc') return copia.sort((a, b) => a.precioCentavos - b.precioCentavos)
    if (orden === 'precio-desc') return copia.sort((a, b) => b.precioCentavos - a.precioCentavos)
    if (orden === 'nombre') return copia.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    return copia.sort((a, b) => Number(b.destacado) - Number(a.destacado))
  }, [productos, linea, objetivo, precioMax, q, servidor, orden])

  const ponerLinea = (l: string | null) => router.replace(l ? `${ruta}?linea=${encodeURIComponent(l)}` : ruta, { scroll: false })
  const activos = [linea, objetivo, precioMax].filter((v) => v != null).length
  const cambiarModo = (m: 'cuadricula' | 'lista') => {
    setModo(m)
    try {
      localStorage.setItem('sumar.vista', m)
    } catch {
      /* sin almacenamiento */
    }
  }
  const limpiar = () => {
    setQ('')
    setObjetivo(null)
    setPrecioMax(null)
    ponerLinea(null)
  }

  return (
    <div className="contenedor">
      <header className={s.cabeza}>
        <p className="antetitulo">Catálogo</p>
        <h1>
          Todo lo que <em>sumamos</em>
        </h1>
        <p className={s.sub}>{productos.length} productos naturistas. Filtra por línea, por objetivo o busca por nombre.</p>
      </header>

      <div className={s.herramientas}>
        <div className={s.buscar}>
          <label htmlFor="q" className="solo-lectores">Buscar producto</label>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <input id="q" type="search" placeholder="Buscar: lavanda, relax, CBD..." value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        </div>
        <button type="button" className={`boton boton-secundario ${s.verFiltros}`} onClick={() => setFiltros(!filtros)} aria-expanded={filtros} aria-controls="filtros">
          Filtros{activos ? ` (${activos})` : ''}
        </button>
        <div className={s.modo} role="group" aria-label="Vista">
          <button type="button" aria-pressed={modo === 'cuadricula'} onClick={() => cambiarModo('cuadricula')}>Cuadrícula</button>
          <button type="button" aria-pressed={modo === 'lista'} onClick={() => cambiarModo('lista')}>Lista</button>
        </div>
      </div>

      <div className={s.cuerpo}>
        <aside className={`${s.filtros} ${filtros ? s.abiertos : ''}`} id="filtros" aria-label="Filtros">
          <fieldset>
            <legend>Línea</legend>
            <div className={s.opciones}>
              <button type="button" className={s.opcion} aria-pressed={!linea} onClick={() => ponerLinea(null)}>Todas</button>
              {LINEAS.map((l) => (
                <button key={l.nombre} type="button" className={s.opcion} aria-pressed={linea === l.nombre} onClick={() => ponerLinea(l.nombre)} style={{ ['--punto' as string]: l.color }}>
                  <span className={s.punto} aria-hidden="true" />
                  {l.nombre} <span className={s.n}>{conteo[l.nombre] ?? 0}</span>
                </button>
              ))}
            </div>
          </fieldset>
          {objetivos.length > 0 && (
            <fieldset>
              <legend>Objetivo de bienestar</legend>
              <div className={s.opciones}>
                <button type="button" className={s.opcion} aria-pressed={!objetivo} onClick={() => setObjetivo(null)}>Todos</button>
                {objetivos.map((o) => (
                  <button key={o} type="button" className={s.opcion} aria-pressed={objetivo === o} onClick={() => setObjetivo(o)}>{o}</button>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend>
              <label htmlFor="precio">Precio máximo: <span className="precio">{pesos(precioMax ?? maxPrecio)}</span></label>
            </legend>
            <input id="precio" type="range" min={minPrecio} max={maxPrecio} step={1000} value={precioMax ?? maxPrecio} onChange={(e) => setPrecioMax(Number(e.target.value))} />
          </fieldset>
          <fieldset>
            <legend><label htmlFor="orden">Ordenar</label></legend>
            <select id="orden" value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
              <option value="destacados">Destacados</option>
              <option value="precio-asc">Precio: menor a mayor</option>
              <option value="precio-desc">Precio: mayor a menor</option>
              <option value="nombre">Nombre</option>
            </select>
          </fieldset>
        </aside>

        <section aria-labelledby="resultado">
          <h2 className="solo-lectores">Productos</h2>
          <p id="resultado" className={s.resultado} aria-live="polite">
            {filtrados.length} {filtrados.length === 1 ? 'producto' : 'productos'}
          </p>
          {filtrados.length ? (
            <div className={`${s.rejilla} ${modo === 'lista' ? s.lista : ''}`}>
              {filtrados.map((p, i) => (
                <TarjetaProducto key={p.id} p={p} modo={modo} prioridad={i < 2} />
              ))}
            </div>
          ) : (
            <div className={s.vacio}>
              <p>No encontramos productos con esos filtros.</p>
              <button type="button" className="boton boton-secundario" onClick={limpiar}>Quitar filtros</button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
