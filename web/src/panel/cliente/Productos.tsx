'use client'
/** Productos: vitrina o lista, con el precio y las existencias editables en su lugar. */
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { LINEAS } from '@/comercio/tipos'
import { pedir, type Fallo } from '../api'
import { cifra, enCampo } from '../campos'
import { numero, pesos, y } from '../formato'
import { Icono } from '../Icono'
import { Frasco, mini, pared, Vacio } from '../piezas'
import type { FilaProducto, FiltroProductos, PaginaProductos } from '../tipos'
import { Herramientas, NoSePudo, Paginas } from './Partes'
import { useLista } from './useLista'
import { useVivo } from './Vivo'

const NOMBRE = { todos: 'Todos', poco: 'Quedan pocos', incompletos: 'Incompletos' } as Record<FiltroProductos, string>
const FILTROS: FiltroProductos[] = ['todos', 'poco', 'incompletos', ...LINEAS]
const ruta = (f: FiltroProductos, pagina = 1) => `/panel/productos?ver=${encodeURIComponent(f)}${pagina > 1 ? `&pagina=${pagina}` : ''}`
type Campo = 'precio' | 'stock'

/** Lo guardado aquí se ve aunque la lista venga de antes; solo mientras el servidor siga en el valor de donde se partió. */
const puestos = new Map<string, { de: number; a: number }>()
const valor = (p: FilaProducto, c: Campo) => {
  const x = puestos.get(`${p.id}-${c}`)
  return x && x.de === p[c] ? x.a : p[c]
}

export function Productos({ d: servidor, forma: inicial, edita }: { d: PaginaProductos; forma: 'vitrina' | 'lista'; edita: boolean }) {
  const { avisar, hacer } = useVivo()
  const l = useLista<FiltroProductos, PaginaProductos>({ d: servidor, filtro: servidor.filtro, api: '/api/panel/productos/lista', campo: 'filtro', ruta })
  const { d, q } = l
  const [forma, setForma] = useState(inicial)
  const [, pinta] = useState(0)

  const poner = (f: 'vitrina' | 'lista') => {
    setForma(f)
    document.cookie = `sumar-forma=${f};path=/panel;max-age=31536000;samesite=lax`
  }
  const cambiar = async (p: FilaProducto, campo: Campo, a: number, vuelta = false): Promise<boolean> => {
    const de = valor(p, campo)
    const clave = `${p.id}-${campo}`
    const que = campo === 'precio' ? pesos(a * 100) : `${numero(a)} ${a === 1 ? 'pieza' : 'piezas'}`
    puestos.set(clave, { de: p[campo], a })
    pinta((n) => n + 1)
    try {
      const r = await hacer(() => pedir<{ valor: number; cambio: boolean }>('/api/panel/productos/campo', { id: p.id, campo, de, a }))
      if (!r.cambio) {
        puestos.set(clave, { de: p[campo], a: r.valor })
        avisar(`${p.nombre} ya había cambiado a ${campo === 'precio' ? pesos(r.valor * 100) : `${numero(r.valor)} piezas`}. No se tocó; revisa y vuelve a escribirlo.`, true)
      } else if (vuelta) avisar(`${p.nombre} volvió a ${que}`)
      else avisar(`${p.nombre}: ${que}`, false, { texto: 'Deshacer', al: () => void cambiar(p, campo, de, true) })
      pinta((n) => n + 1)
      return r.cambio
    } catch (e) {
      puestos.set(clave, { de: p[campo], a: de })
      pinta((n) => n + 1)
      const f = e as Fallo
      avisar(f.estado === 0 ? `Sin conexión: ${p.nombre} se quedó como estaba.` : `${p.nombre} se quedó como estaba. ${f.message}`, true, { texto: 'Reintentar', al: () => void cambiar(p, campo, a) })
      return false
    }
  }
  const comun = { edita, cambiar, falta: l.filtro === 'incompletos' }
  // En «Todos» la vitrina va por línea, como en la tienda.
  const grupos = LINEAS.map((linea) => ({ linea, de: d.filas.filter((p) => p.linea === linea) })).filter((g) => g.de.length)

  return (
    <div className="productos">
      <Herramientas
        nombre="Filtros de productos"
        filtros={FILTROS.map((f) => ({ f, texto: NOMBRE[f] ?? f, cuenta: d.cuentas[f] }))}
        actual={l.filtro}
        ruta={ruta}
        ir={l.ir}
        texto={l.texto}
        escribir={l.escribir}
        busca="Buscar producto por nombre"
        ejemplo="Nombre del producto"
      >
        <div className="segmentos formas" role="group" aria-label="Cómo se ven">
          <button type="button" aria-pressed={forma === 'vitrina'} onClick={() => poner('vitrina')}>
            <Icono n="cuadros" /> Vitrina
          </button>
          <button type="button" aria-pressed={forma === 'lista'} onClick={() => poner('lista')}>
            <Icono n="lista" /> Lista
          </button>
        </div>
      </Herramientas>
      <p className="oculto" role="status">
        {l.espera ? 'Buscando' : `${numero(d.total)} productos`}
      </p>
      <div className="lista-zona" data-espera={l.espera || undefined}>
        {l.mal ? (
          <NoSePudo mal={l.mal} otra={l.reintentar} />
        ) : !d.filas.length ? (
          <Sin q={q} filtro={l.filtro} ir={l.ir} borrar={() => l.escribir('')} />
        ) : forma === 'vitrina' ? (
          grupos.map((g) => (
            <section key={g.linea} className="estante-g" aria-labelledby={`l-${pared(g.linea)}`}>
              <h2 id={`l-${pared(g.linea)}`}>{g.linea}</h2>
              <ul className={`estante ${pared(g.linea)}`}>
                {g.de.map((p) => (
                  <Pieza key={p.id} p={p} {...comun} />
                ))}
              </ul>
            </section>
          ))
        ) : (
          <Tabla filas={d.filas} {...comun} />
        )}
        {!l.mal && <Paginas {...d} filas={d.filas.length} ir={(n) => l.ir(l.filtro, undefined, n)} />}
      </div>
    </div>
  )
}

interface Comun {
  edita: boolean
  falta: boolean
  cambiar: (p: FilaProducto, c: Campo, a: number) => Promise<boolean>
}

const Aviso = ({ p }: { p: FilaProducto }) => {
  const s = valor(p, 'stock')
  if (!p.activo) return <span className="seña">No se ve en la tienda</span>
  if (s > p.minimo) return null
  return <span className="seña mal">{s ? 'Quedan pocos' : 'Agotado'}</span>
}

function Pieza({ p, edita, falta, cambiar }: { p: FilaProducto } & Comun) {
  return (
    <li className={p.activo ? 'pieza' : 'pieza apagada'}>
      <span className="nicho">
        {p.foto ? <img src={mini(p.foto, 256)} alt="" width={256} height={320} loading="lazy" decoding="async" /> : <span className="sin-foto">Sin foto</span>}
      </span>
      <div className="pieza-texto">
        <Link href={`/panel/productos/${p.id}`} className="nombre">
          {p.nombre}
        </Link>
        {p.presentacion && <span className="detalle">{p.presentacion}</span>}
        <Aviso p={p} />
        {falta && p.falta.length > 0 && <span className="seña">Falta {y(p.falta)}</span>}
      </div>
      <div className="cifras">
        <Cifra p={p} campo="precio" edita={edita} cambiar={cambiar} visible />
        <Cifra p={p} campo="stock" edita={edita} cambiar={cambiar} visible />
      </div>
    </li>
  )
}

function Tabla({ filas, edita, falta, cambiar }: { filas: FilaProducto[] } & Comun) {
  return (
    <table className="tabla tabla-pro" role="table">
      <caption className="oculto">Productos</caption>
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader">Producto</th>
          <th role="columnheader">Línea</th>
          <th role="columnheader">{falta ? 'Falta' : 'Aviso'}</th>
          <th role="columnheader">Precio</th>
          <th role="columnheader">Existencias</th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {filas.map((p) => (
          <tr role="row" key={p.id}>
            <td role="cell" className="c-pro">
              <div>
                <Frasco a={p} />
                <span className="dos">
                  <Link href={`/panel/productos/${p.id}`}>{p.nombre}</Link>
                  {p.presentacion && <span>{p.presentacion}</span>}
                </span>
              </div>
            </td>
            <td role="cell" className="c-linea">
              {p.linea}
            </td>
            <td role="cell" className="c-aviso">
              {falta && p.falta.length ? <span className="seña">{y(p.falta)}</span> : <Aviso p={p} />}
            </td>
            <td role="cell" className="c-precio">
              <Cifra p={p} campo="precio" edita={edita} cambiar={cambiar} />
            </td>
            <td role="cell" className="c-stock">
              <Cifra p={p} campo="stock" edita={edita} cambiar={cambiar} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Un número que se cambia en su lugar: Enter o salir guarda, Esc lo deja como estaba. */
function Cifra({ p, campo, edita, cambiar, visible }: { p: FilaProducto; campo: Campo; edita: boolean; cambiar: Comun['cambiar']; visible?: boolean }) {
  const { avisar } = useVivo()
  const ahora = valor(p, campo)
  const [t, setT] = useState(() => enCampo(ahora))
  const [va, setVa] = useState(false)
  const caja = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (document.activeElement !== caja.current) setT(enCampo(ahora))
  }, [ahora])
  const etiqueta = campo === 'precio' ? 'Precio' : 'Existencias'
  if (!edita)
    return (
      <span className="cifra fija">
        {visible && <span>{etiqueta}</span>}
        <b>{campo === 'precio' ? pesos(ahora * 100) : numero(ahora)}</b>
      </span>
    )
  const guarda = async () => {
    const n = cifra(t, campo === 'stock')
    if (n === ahora) return setT(enCampo(ahora))
    if (n === null || n > 100_000 || (campo === 'precio' && n < 1)) {
      setT(enCampo(ahora))
      return avisar(campo === 'precio' ? 'El precio va de $1 a $100,000. Se quedó el que estaba.' : 'Las existencias van en piezas completas, de 0 a 100,000. Se quedaron las que estaban.', true)
    }
    setVa(true)
    await cambiar(p, campo, n)
    setVa(false)
  }
  return (
    <label className={`cifra c-${campo}`} aria-busy={va || undefined}>
      <span className={visible ? undefined : 'oculto'}>
        {etiqueta}
        <span className="oculto"> de {p.nombre}</span>
      </span>
      <span className="caja">
        {campo === 'precio' && <i aria-hidden="true">$</i>}
        <input
          ref={caja}
          value={t}
          inputMode={campo === 'precio' ? 'decimal' : 'numeric'}
          enterKeyHint="done"
          autoComplete="off"
          maxLength={10}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setT(e.target.value)}
          onBlur={() => void guarda()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
            if (e.key === 'Escape') {
              setT(enCampo(ahora))
              const n = e.currentTarget
              requestAnimationFrame(() => n.blur())
            }
          }}
        />
      </span>
    </label>
  )
}

function Sin({ q, filtro, ir, borrar }: { q: string; filtro: FiltroProductos; ir: (f: FiltroProductos) => void; borrar: () => void }) {
  if (q)
    return (
      <Vacio
        titulo={`Nada con «${q}»`}
        accion={
          <button type="button" className="b linea" onClick={() => (filtro === 'todos' ? borrar() : ir('todos'))}>
            {filtro === 'todos' ? 'Quitar la búsqueda' : 'Buscar en todos'}
          </button>
        }
      >
        Prueba con una sola palabra del nombre.
      </Vacio>
    )
  if (filtro === 'poco') return <Vacio titulo="Hay suficiente de todo">Cuando un producto llegue a su aviso de existencias aparece aquí.</Vacio>
  if (filtro === 'incompletos') return <Vacio titulo="Todas las fichas están completas">Tienen foto, presentación e ingredientes.</Vacio>
  return <Vacio titulo="Todavía no hay productos aquí">Los que agregues a esta línea aparecen en esta vitrina.</Vacio>
}

export const Anuncia = () => null
