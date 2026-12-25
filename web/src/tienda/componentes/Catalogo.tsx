'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useMemo, useState } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { coincide } from '../busqueda'
import { LINEAS, pesos, whatsapp } from '../datos'
import { TarjetaProducto } from './TarjetaProducto'
import { LINEAS_PATIO, lineaPatio, vars } from '@/patio/vestir'
import { DEMO } from '../ruta'

type Orden = 'destacados' | 'precio-asc' | 'precio-desc' | 'nombre'

// Las líneas van en el orden de los patios, igual que en la portada y en la barra.
const lugarPatio = (n: string) => LINEAS_PATIO.findIndex((l) => l.id === lineaPatio(n)?.id)
const POR_PATIO = [...LINEAS].sort((a, b) => lugarPatio(a.nombre) - lugarPatio(b.nombre))

// Abre el catálogo el producto que recibe en cada patio; después, el resto en su orden.
const lugarInicial = (slug: string) => {
  const i = LINEAS_PATIO.findIndex((l) => l.inicial === slug)
  return i < 0 ? LINEAS_PATIO.length : i
}

/**
 * El filtro de línea vive en la dirección. Se lee en un componente aparte: useSearchParams obliga a React a tirar lo que ya
 * estaba pintado dentro de su Suspense y crearlo otra vez, y cuando ahí estaba el catálogo entero el título «aparecía» un segundo tarde.
 */
export function Catalogo({ productos }: { productos: ProductoVista[] }) {
  const [linea, setLinea] = useState<string | null>(null)
  return (
    <>
      <Suspense>
        <LeeLinea alLeer={setLinea} />
      </Suspense>
      <CatalogoVista productos={productos} linea={linea} />
    </>
  )
}

function LeeLinea({ alLeer }: { alLeer: (linea: string | null) => void }) {
  const linea = useSearchParams().get('linea')
  useEffect(() => alLeer(linea), [alLeer, linea])
  return null
}

function CatalogoVista({ productos, linea }: { productos: ProductoVista[]; linea: string | null }) {
  const router = useRouter()
  const ruta = usePathname()
  const [q, setQ] = useState('')
  const [servidor, setServidor] = useState<Set<number> | null>(null)
  const [objetivo, setObjetivo] = useState<string | null>(null)
  const [precioMax, setPrecioMax] = useState<number | null>(null)
  const [orden, setOrden] = useState<Orden>('destacados')
  const [ajustes, setAjustes] = useState(false)

  // Búsqueda tolerante en el servidor (pg_trgm) para errores de dedo; la local responde al instante.
  useEffect(() => {
    const t = q.trim()
    if (DEMO || t.length < 3) return setServidor(null)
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
  const objetivos = useMemo(
    () => [...new Set(productos.map((p) => p.objetivo).filter(Boolean))].sort(),
    [productos],
  )
  const precios = productos.map((p) => p.precioCentavos)
  const minPrecio = Math.floor(Math.min(...precios, 10000) / 1000) * 1000
  const maxPrecio = Math.ceil(Math.max(...precios, 10000) / 1000) * 1000

  const filtrados = useMemo(() => {
    const lista = productos.filter(
      (p) =>
        (!linea || p.linea === linea) &&
        (!objetivo || p.objetivo === objetivo) &&
        (precioMax == null || p.precioCentavos <= precioMax) &&
        (coincide(q, `${p.nombre} ${p.linea} ${p.objetivo} ${p.descripcion}`) ||
          !!servidor?.has(p.id)),
    )
    const copia = [...lista]
    if (orden === 'precio-asc') return copia.sort((a, b) => a.precioCentavos - b.precioCentavos)
    if (orden === 'precio-desc') return copia.sort((a, b) => b.precioCentavos - a.precioCentavos)
    if (orden === 'nombre') return copia.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    return copia.sort((a, b) => Number(b.destacado) - Number(a.destacado) || lugarInicial(a.slug) - lugarInicial(b.slug))
  }, [productos, linea, objetivo, precioMax, q, servidor, orden])

  const ponerLinea = (l: string | null) =>
    router.replace(l ? `${ruta}?linea=${encodeURIComponent(l)}` : ruta, { scroll: false })
  const activos = [linea, objetivo, precioMax].filter((v) => v != null).length
  const limpiar = () => {
    setQ('')
    setObjetivo(null)
    setPrecioMax(null)
    ponerLinea(null)
  }

  return (
    <div className="contenedor catalogo">
      <div className="cab">
        <div>
          <h1>Todos al sol</h1>
          <p className="sub">
            Elige una línea o busca lo que necesitas.
          </p>
        </div>
        <label className="busca">
          <span className="oculto">Buscar producto</span>
          <svg className="i" aria-hidden="true">
            <use href="#i-busca" />
          </svg>
          <input
            id="q"
            type="search"
            placeholder="Busca por nombre o uso"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
          />
        </label>
      </div>

      <div className="filtros" role="group" aria-label="Filtrar por línea">
        <button
          type="button"
          className="ficha-pieza"
          aria-pressed={!linea}
          onClick={() => ponerLinea(null)}
          style={{ ['--fondo' as string]: 'var(--tinta)', ['--texto' as string]: 'var(--papel)' }}
        >
          Todos <b>{productos.length}</b>
        </button>
        {POR_PATIO.map((l) => (
          <button
            key={l.nombre}
            type="button"
            className="ficha-pieza"
            aria-pressed={linea === l.nombre}
            onClick={() => ponerLinea(l.nombre)}
            style={vars(lineaPatio(l.nombre)?.paleta ?? 'rojo')}
          >
            {l.nombre} <b>{conteo[l.nombre] ?? 0}</b>
          </button>
        ))}
      </div>

      <button
        type="button"
        className="ficha-pieza mas-filtros"
        aria-expanded={ajustes}
        aria-controls="ajustes"
        onClick={() => setAjustes(!ajustes)}
      >
        {ajustes ? 'Ocultar filtros' : 'Objetivo, precio y orden'}
      </button>
      <div className="ajustes" id="ajustes" data-abiertos={ajustes || undefined}>
        {objetivos.length > 0 && (
          <label className="campo">
            <span>Objetivo de bienestar</span>
            <select value={objetivo ?? ''} onChange={(e) => setObjetivo(e.target.value || null)}>
              <option value="">Todos</option>
              {objetivos.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="campo">
          <span>
            Precio máximo: <b>{pesos(precioMax ?? maxPrecio)}</b>
          </span>
          <input
            id="precio"
            type="range"
            min={minPrecio}
            max={maxPrecio}
            step={1000}
            value={precioMax ?? maxPrecio}
            onChange={(e) => setPrecioMax(Number(e.target.value))}
          />
        </label>
        <label className="campo">
          <span>Ordenar</span>
          <select id="orden" value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>
            <option value="destacados">Destacados</option>
            <option value="precio-asc">Precio: menor a mayor</option>
            <option value="precio-desc">Precio: mayor a menor</option>
            <option value="nombre">Nombre</option>
          </select>
        </label>
      </div>

      <section aria-labelledby="resultado">
        <h2 className="oculto">Productos</h2>
        <p id="resultado" className="cuantos" aria-live="polite">
          {filtrados.length} {filtrados.length === 1 ? 'producto' : 'productos'}
          {activos ? ' con filtros' : ''}
        </p>
        {filtrados.length ? (
          <div
            className="estante"
            style={vars(linea ? (lineaPatio(linea)?.paleta ?? 'rojo') : 'rojo')}
          >
            {filtrados.map((p, i) => (
              <TarjetaProducto key={p.id} p={p} prioridad={i < 2} />
            ))}
          </div>
        ) : (
          <div className="nada">
            <p>
              No encontramos nada así. Prueba con otra palabra o{' '}
              <a href={whatsapp(q ? `Hola, busco: ${q}` : 'Hola, busco un producto')} target="_blank" rel="noopener">
                pregúntanos por WhatsApp
              </a>
              .
            </p>
            <button type="button" className="boton" onClick={limpiar}>
              Ver todos
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
