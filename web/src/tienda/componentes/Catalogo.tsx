'use client'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ProductoVista } from '@/servicios/catalogo'
import { coincide } from '../busqueda'
import { pesos, whatsapp } from '../datos'
import { TarjetaProducto } from './TarjetaProducto'
import { altos, Arte, en } from '@/sol/Escena'
import { CABEZAS, ORDEN } from '@/sol/lineas'
import { LINEAS_SOL, lineaSol, tinte, variables } from '@/sol/vestir'
import { DEMO } from '../ruta'

type Orden = 'destacados' | 'precio-asc' | 'precio-desc' | 'nombre'

// Abre el catálogo un producto de cada línea; después, el resto en su orden.
const lugarInicial = (slug: string) => {
  const i = LINEAS_SOL.findIndex((l) => l.inicial === slug)
  return i < 0 ? LINEAS_SOL.length : i
}

/**
 * El filtro de línea vive en la dirección. Se lee en un componente aparte: useSearchParams obliga a React a tirar lo que ya
 * estaba pintado dentro de su Suspense y crearlo otra vez, y cuando ahí estaba el catálogo entero el título «aparecía» un segundo tarde.
 */
export function Catalogo({ productos }: { productos: ProductoVista[] }) {
  const [pide, setPide] = useState<Pide>({ linea: null, objetivo: null })
  return (
    <>
      <Suspense>
        <LeePide alLeer={setPide} />
      </Suspense>
      <CatalogoVista productos={productos} {...pide} />
    </>
  )
}

interface Pide { linea: string | null; objetivo: string | null }
function LeePide({ alLeer }: { alLeer: (p: Pide) => void }) {
  const q = useSearchParams()
  const linea = q.get('linea'), objetivo = q.get('objetivo')
  // Antes de pintar: al llegar desde la portada, la hoja ya sale con su línea.
  useLayoutEffect(() => {
    alLeer({ linea, objetivo })
    delete document.documentElement.dataset.linea
  }, [alLeer, linea, objetivo])
  return null
}

const DENSIDAD = (k: number) => (k > 3 ? 100 : k > 1 ? 88 : 20)

function CatalogoVista({ productos, linea, objetivo }: { productos: ProductoVista[] } & Pide) {
  const router = useRouter()
  const ruta = usePathname()
  const [q, setQ] = useState('')
  const [servidor, setServidor] = useState<Set<number> | null>(null)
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

  const l = linea ? lineaSol(linea) : undefined
  // La tira de prueba: en «Todos» las líneas; dentro de una línea, sus objetivos. Entre más productos deja, más cargada la franja.
  const deLinea = useMemo(() => (l ? productos.filter((p) => p.linea === l.nombre) : productos), [productos, l])
  const objetivos = useMemo(() => {
    const c = new Map<string, number>()
    for (const p of deLinea) if (p.objetivo) c.set(p.objetivo, (c.get(p.objetivo) ?? 0) + 1)
    return [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
  }, [deLinea])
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
    if (linea) return copia.sort((a, b) => (ORDEN.get(a.slug) ?? 999) - (ORDEN.get(b.slug) ?? 999))
    return copia.sort((a, b) => Number(b.destacado) - Number(a.destacado) || lugarInicial(a.slug) - lugarInicial(b.slug))
  }, [productos, linea, objetivo, precioMax, q, servidor, orden])

  const pon = (linea: string | null, objetivo: string | null = null) => {
    const d = new URLSearchParams()
    if (linea) d.set('linea', linea)
    if (objetivo) d.set('objetivo', objetivo)
    router.replace(d.size ? `${ruta}?${d}` : ruta, { scroll: false })
  }
  // En celular la tira se recorre de lado: la franja elegida queda a la vista.
  const tira = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const f = tira.current, b = f?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (f && b) f.scrollLeft = b.offsetLeft - (f.clientWidth - b.offsetWidth) / 2
  }, [linea, objetivo])
  const activos = [objetivo, precioMax].filter((v) => v != null).length
  const fijo = !!l && !activos && !q.trim() && orden === 'destacados'
  const limpiar = () => {
    setQ('')
    setPrecioMax(null)
    pon(null)
  }
  const franja = (clave: string, n: number, elegida: boolean, al: () => void, clase = '', densidad = DENSIDAD(n)) => (
    <button key={clave} type="button" className={clase} data-clara={densidad < 50 || undefined} aria-pressed={elegida} onClick={al} style={variables({ '--k': `${densidad}%` })}>
      <span>{clave}</span> <b>{n}</b>
    </button>
  )

  return (
    <div className={`escena catalogo ${tinte(l?.nombre)}`} data-linea={l?.id ?? 'todos'}>
      {CABEZAS.map((c) => {
        const aqui = (l?.id ?? 'todos') === c.id, H = aqui ? 'h1' : 'p', x = LINEAS_SOL.find((s) => s.id === c.id)
        return (
          <header key={c.id} className={`hoja cabeza l-${c.id}`} data-cabeza={c.id} data-letra={c.clara} style={altos(c.hoja)}>
            <Arte hoja={c.hoja} />
            <H className="p n" style={en(...c.n)}>{c.titulo[0]}{c.titulo[1] && <> <br />{c.titulo[1]}</>}</H>
            <p className="p f" style={en(...c.p)}>{x ? dice(x.nombre, productos) : 'Elige una línea o busca lo que necesitas.'}</p>
            <Arte hoja={c.hoja} frente />
          </header>
        )
      })}

      <div className="tira" ref={tira} role="group" aria-label={l ? 'Filtrar por objetivo' : 'Filtrar por línea'}>
        {l ? (
          <>
            {franja('Todas', deLinea.length, !objetivo, () => pon(linea), '', 100)}
            {objetivos.map(([o, n]) => franja(o, n, objetivo === o, () => pon(linea, objetivo === o ? null : o)))}
          </>
        ) : (
          LINEAS_SOL.map((s) => franja(s.nombre, productos.filter((p) => p.linea === s.nombre).length, false, () => pon(s.nombre), tinte(s.nombre), 100))
        )}
      </div>

      <div className="herramientas">
        <label className="campo busca">
          <span>Buscar<span className="oculto"> producto</span>{l && ` en ${l.nombre}`}</span>
          <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        </label>
      <button type="button" className="mas-filtros" aria-expanded={ajustes} aria-controls="ajustes" onClick={() => setAjustes(!ajustes)}>
        {ajustes ? 'Ocultar' : l ? 'Precio y orden' : 'Objetivo, precio y orden'}
      </button>
      <div className="ajustes" id="ajustes" data-abiertos={ajustes || undefined}>
        {!l && (
          <label className="campo">
            <span>Objetivo de bienestar</span>
            <select value={objetivo ?? ''} onChange={(e) => pon(linea, e.target.value || null)}>
              <option value="">Todos</option>
              {objetivos.map(([o, n]) => (
                <option key={o} value={o}>
                  {o} ({n})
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
      </div>

      <section aria-labelledby="resultado">
        <h2 className="oculto">Lista de productos</h2>
        <p id="resultado" className="cuantos" aria-live="polite">
          {filtrados.length} {filtrados.length === 1 ? 'producto' : 'productos'}
          {objetivo && ` para ${objetivo.toLowerCase()}`}
          {precioMax != null && ` de hasta ${pesos(precioMax)}`}
          {(activos > 0 || q.trim()) && (
            <button type="button" onClick={() => { setQ(''); setPrecioMax(null); pon(linea) }}>
              Quitar filtros
            </button>
          )}
        </p>
        {filtrados.length ? (
          <div className="estante" data-muro={fijo || undefined}>
            {filtrados.map((p, i) => (
              <TarjetaProducto key={p.id} p={p} turno={i} fijo={fijo} />
            ))}
          </div>
        ) : (
          <div className="nada">
            <p className="n">Aquí no se reveló nada</p>
            <p>
              No tenemos {q.trim() ? `«${q.trim()}»` : 'productos con esos filtros'}. Prueba con otra palabra o{' '}
              <a href={whatsapp(q ? `Hola, busco: ${q}` : 'Hola, busco un producto')} target="_blank" rel="noopener">
                pregúntanos por WhatsApp
              </a>
              .
            </p>
            <button type="button" className="btn" onClick={limpiar}>
              Ver todos
            </button>
          </div>
        )}
      </section>

      <section className="ayuda" aria-labelledby="t-ayuda">
        <h2 id="t-ayuda" className="n">¿No sabes cuál?</h2>
        <p>Cuéntanos por WhatsApp y te ayudamos a escoger.</p>
        <a className="btn" href={whatsapp(l ? `Hola, me ayudan a escoger en ${l.nombre}?` : 'Hola, me ayudan a escoger?')} target="_blank" rel="noopener">
          Escribir por WhatsApp
        </a>
        {l && (
          <nav aria-label="Otras líneas">
            {LINEAS_SOL.filter((s) => s.id !== l.id).map((s) => (
              <Link key={s.id} href={`/catalogo?linea=${encodeURIComponent(s.nombre)}`} className={`n t-${s.id}`}>
                {s.nombre}
              </Link>
            ))}
            <Link href="/catalogo" className="n">
              Todos
            </Link>
          </nav>
        )}
      </section>
    </div>
  )
}

const NUMEROS = ['', 'Una', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez', 'Once', 'Doce', 'Trece', 'Catorce', 'Quince']
const QUE: Record<string, (n: string, uno: boolean) => string> = {
  Microdosis: (n, u) => `${n} ${u ? 'fórmula' : 'fórmulas'} en gotero de 30 ml.`,
  Tinturas: (n, u) => `${n} ${u ? 'fórmula' : 'fórmulas'} de 13+1.`,
  CBD: () => 'Cannabidiol Full Spectrum en gotero.',
  Aromaterapia: (n, u) => `${n === 'Una' ? 'Un' : n} ${u ? 'aroma' : 'aromas'} en roll-on.`,
  'Cuidado personal': () => 'Ungüento, desodorantes, crema y lubricante.',
}
/** Qué hay en la línea y entre qué precios, con lo que de verdad hay a la venta. */
function dice(linea: string, productos: ProductoVista[]) {
  const c = productos.filter((p) => p.linea === linea).map((p) => p.precioCentavos)
  if (!c.length) return ''
  const a = Math.min(...c), b = Math.max(...c)
  return `${QUE[linea]?.(NUMEROS[c.length] ?? String(c.length), c.length === 1) ?? ''} ${a === b ? `${pesos(a)}${c.length > 1 ? ' cada uno' : ''}.` : c.length < 5 && new Set(c).size === 2 ? `${pesos(a)} y ${pesos(b)}.` : `De ${pesos(a)} a ${pesos(b)}.`}`
}
