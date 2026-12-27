'use client'
/** Ficha de un producto por secciones, con vista previa al lado y un solo botón que guarda todo. */
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { LINEAS } from '@/comercio/tipos'
import { pedir, type Fallo } from '../api'
import { cifra, enCampo, PROMETE } from '../campos'
import { pesos } from '../formato'
import { Icono } from '../Icono'
import { pared } from '../piezas'
import type { FichaProducto, Linea } from '../tipos'
import { CambiaFoto } from './CambiaFoto'
import { Dialogo } from './Dialogo'
import { useSinGuardar } from './useSinGuardar'
import { useVivo } from './Vivo'
import { pub } from '@/tienda/ruta'

interface Valores {
  nombre: string
  linea: Linea
  presentacion: string
  objetivo: string
  precio: string
  stock: string
  stockMinimo: string
  descripcion: string
  modoUso: string
  ingredientes: string
  varianteDe: number | null
  activo: boolean
  ventaEnLinea: boolean
  destacado: boolean
  foto: number | null
  /** Solo para enseñarla; no se guarda. */
  fotoUrl: string | null
}
const de = (p: FichaProducto): Valores => ({
  nombre: p.nombre, linea: p.linea, presentacion: p.presentacion, objetivo: p.objetivo, precio: enCampo(p.precio), stock: String(p.stock), stockMinimo: String(p.minimo), descripcion: p.descripcion,
  modoUso: p.modoUso, ingredientes: p.ingredientes, varianteDe: p.varianteDe, activo: p.activo, ventaEnLinea: p.enLinea, destacado: p.destacado, foto: p.fotoId, fotoUrl: p.foto,
})
const NUEVO: Valores = { nombre: '', linea: 'Tinturas', presentacion: '', objetivo: '', precio: '', stock: '', stockMinimo: '5', descripcion: '', modoUso: '', ingredientes: '', varianteDe: null, activo: true, ventaEnLinea: true, destacado: false, foto: null, fotoUrl: null }
type Clave = keyof Valores
const distintas = (a: Valores, b: Valores) => (Object.keys(a) as Clave[]).filter((k) => k !== 'fotoUrl' && a[k] !== b[k])

/** Solo esos campos; la dirección de la foto va con su número. */
const solo = (v: Valores, k: Clave[]): Partial<Valores> => Object.fromEntries([...k, ...(k.includes('foto') ? ['fotoUrl' as const] : [])].map((x) => [x, v[x]]))

/** Lo primero que impide guardar, para que lo diga el botón. */
function falta(v: Valores): [Clave, string] | null {
  if (v.nombre.trim().length < 2) return ['nombre', 'Falta el nombre']
  const p = cifra(v.precio)
  if (p === null || p < 1 || p > 100_000) return ['precio', v.precio.trim() ? 'Revisa el precio' : 'Falta el precio']
  if (cifra(v.stock, true) === null) return ['stock', v.stock.trim() ? 'Revisa las existencias' : 'Faltan las existencias']
  if (cifra(v.stockMinimo, true) === null) return ['stockMinimo', 'Revisa el aviso de existencias']
  return null
}

export function Editor({ p, principales, edita }: { p: FichaProducto | null; principales: { id: number; nombre: string }[]; edita: boolean }) {
  const router = useRouter()
  const { avisar, hacer } = useVivo()
  const [base, setBase] = useState<Valores>(() => (p ? de(p) : NUEVO))
  const [v, setV] = useState(base)
  const [version, setVersion] = useState(p?.version ?? null)
  const [va, setVa] = useState(false)
  const [mal, setMal] = useState('')
  const [previa, setPrevia] = useState(false)
  const [rescatado, setRescatado] = useState(false)
  const forma = useRef<HTMLFormElement>(null)
  const cajon = `sumar-ficha-${p?.id ?? 'nueva'}`
  const cambios = distintas(v, base)
  const sucio = edita && cambios.length > 0
  const f = falta(v)
  const pon = <K extends Clave>(k: K, x: Valores[K]) => setV((a) => ({ ...a, [k]: x }))
  const guardia = useSinGuardar(sucio)

  // Otra persona guardó mientras esta pantalla estaba abierta: entra lo nuevo y se respeta lo que aquí se escribió.
  // Lo que llega con fecha anterior a lo último guardado es la pantalla de antes: no regresa nada.
  const vista = useRef(p?.version)
  useEffect(() => {
    if (!p || p.version <= (vista.current ?? '')) return
    vista.current = p.version
    const n = de(p)
    setV((a) => ({ ...n, ...solo(a, distintas(a, base)) }))
    setBase(n)
    setVersion(p.version)
  }, [p, base])

  // Lo escrito sobrevive a recargar, a «Atrás» y a que se apague el teléfono con la pestaña abierta.
  useEffect(() => {
    try {
      const g = JSON.parse(sessionStorage.getItem(cajon) ?? 'null') as Partial<Valores> | null
      if (g && edita) {
        setV((a) => ({ ...a, ...g }))
        setRescatado(true)
      }
    } catch {}
  }, [cajon, edita])
  const montado = useRef(false)
  useEffect(() => {
    if (!montado.current) return void (montado.current = true)
    try {
      if (sucio) sessionStorage.setItem(cajon, JSON.stringify(solo(v, cambios)))
      else sessionStorage.removeItem(cajon)
    } catch {}
  })

  const guardar = async (): Promise<boolean> => {
    if (va) return false
    if (f) {
      const n = forma.current?.elements.namedItem(f[0]) as HTMLElement | null
      n?.focus()
      return false
    }
    setVa(true)
    setMal('')
    const datos = Object.fromEntries(
      (p ? cambios : (Object.keys(v) as Clave[]).filter((k) => k !== 'fotoUrl')).map((k) => [k, k === 'precio' ? cifra(v.precio) : k === 'stock' || k === 'stockMinimo' ? cifra(v[k], true) : v[k]]),
    )
    try {
      const r = await hacer(() => pedir<{ id: number; version: string }>('/api/panel/productos/guardar', { id: p?.id ?? null, version, habia: p && cambios.includes('stock') ? cifra(base.stock, true) : null, datos }))
      setBase(v)
      setVersion(r.version)
      vista.current = r.version
      setRescatado(false)
      sessionStorage.removeItem(cajon)
      avisar(p ? 'Guardado. Ya se ve así en la tienda.' : `${v.nombre.trim()} quedó agregado`)
      if (!p) router.replace(`/panel/productos/${r.id}`)
      else router.refresh()
      return true
    } catch (e) {
      const x = e as Fallo
      setMal(x.estado === 0 ? 'No hay conexión. Lo que escribiste sigue aquí: guarda otra vez cuando regrese.' : x.message)
      if (x.estado === 409) router.refresh()
      return false
    } finally {
      setVa(false)
    }
  }
  const texto = (k: 'nombre' | 'presentacion' | 'objetivo', titulo: string, max: number, ejemplo?: string, nota?: ReactNode) => (
    <Campo titulo={titulo} nota={nota}>
      <input name={k} value={v[k]} maxLength={max} placeholder={ejemplo} autoComplete="off" onChange={(e) => pon(k, e.target.value)} />
    </Campo>
  )
  const largo = (k: 'descripcion' | 'modoUso' | 'ingredientes', titulo: string, max: number, filas: number, nota?: ReactNode) => (
    <Campo titulo={titulo} nota={nota ?? (k !== 'ingredientes' && PROMETE.test(v[k]) ? <Consejo /> : v[k].length > max * 0.85 ? `Van ${v[k].length} de ${max} letras.` : null)}>
      <textarea name={k} value={v[k]} maxLength={max} rows={filas} onChange={(e) => pon(k, e.target.value)} />
    </Campo>
  )
  const numeroDe = (k: 'precio' | 'stock' | 'stockMinimo', titulo: string, nota?: string) => (
    <Campo titulo={titulo} nota={nota}>
      <span className={k === 'precio' ? 'con-signo' : undefined}>
        {k === 'precio' && <i aria-hidden="true">$</i>}
        <input name={k} value={v[k]} inputMode={k === 'precio' ? 'decimal' : 'numeric'} maxLength={10} autoComplete="off" onChange={(e) => pon(k, e.target.value)} />
      </span>
    </Campo>
  )
  const casilla = (k: 'activo' | 'ventaEnLinea' | 'destacado', titulo: string, nota: string) => (
    <label className="palanca">
      <input type="checkbox" role="switch" name={k} checked={v[k]} onChange={(e) => pon(k, e.target.checked)} />
      <span>
        <b>{titulo}</b>
        <small>{nota}</small>
      </span>
    </label>
  )

  return (
    <div className="editor">
      <form
        ref={forma}
        className="ficha"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void guardar()
        }}
      >
        {!edita && <p className="nota aparte">Tu rol puede ver la ficha, no cambiarla.</p>}
        {rescatado && sucio && (
          <p className="aparte" role="status">
            Aquí sigue lo que no habías guardado.{' '}
            <button type="button" className="b texto" onClick={() => { setV(base); setRescatado(false) }}>
              Descartarlo
            </button>
          </p>
        )}
        <fieldset disabled={!edita}>
          <legend>Foto</legend>
          <div className="foto-ficha">
            <span className={`nicho ${pared(v.linea)}`}>{v.fotoUrl ? <img src={v.fotoUrl} alt={`Foto actual de ${v.nombre || 'el producto'}`} width={360} height={450} /> : <span className="sin-foto">Sin foto</span>}</span>
            {edita && (
              <div>
                <CambiaFoto nombre={v.nombre} slug={p?.slug ?? ''} tiene={!!v.fotoUrl} alListo={(s) => setV((a) => ({ ...a, foto: s.id, fotoUrl: s.foto }))} />
                <p className="nota">Un solo frasco, de frente y con luz pareja. Puedes tomarla con el teléfono.</p>
              </div>
            )}
          </div>
        </fieldset>
        <fieldset disabled={!edita}>
          <legend>Nombre y línea</legend>
          {texto('nombre', 'Nombre', 160)}
          <Campo titulo="Línea">
            <select name="linea" value={v.linea} onChange={(e) => pon('linea', e.target.value as Linea)}>
              {LINEAS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Campo>
          {texto('presentacion', 'Presentación', 120, 'Gotero 30 ml')}
          {texto('objetivo', 'Para qué acompaña', 80, 'Descanso y calma', PROMETE.test(v.objetivo) && <Consejo />)}
        </fieldset>
        <fieldset disabled={!edita}>
          <legend>Precio y existencias</legend>
          {numeroDe('precio', 'Precio, IVA incluido')}
          {numeroDe('stock', 'Existencias')}
          {numeroDe('stockMinimo', 'Avisar cuando queden', 'Desde ese número aparece en Hoy y en «Quedan pocos».')}
        </fieldset>
        <fieldset disabled={!edita} className="ancha">
          <legend>Textos de la ficha</legend>
          {largo('descripcion', 'Descripción', 2000, 5)}
          {largo('modoUso', 'Modo de uso', 1000, 3)}
          {largo('ingredientes', 'Ingredientes', 2000, 3, v.ingredientes.trim() ? undefined : 'Cópialos de la etiqueta, separados por comas.')}
        </fieldset>
        <fieldset disabled={!edita} className="ancha">
          <legend>En la tienda</legend>
          {casilla('activo', 'Se ve en la tienda', 'Apágalo para esconderlo sin borrar nada.')}
          {casilla('ventaEnLinea', 'Se paga en línea', 'Apagado, se pide por WhatsApp.')}
          {casilla('destacado', 'Destacado', 'Sale antes que los demás.')}
          <Campo titulo="Es otra presentación de" nota="Para el mismo producto en otro tamaño. Tiene su precio y sus existencias.">
            <select name="varianteDe" value={v.varianteDe ?? ''} onChange={(e) => pon('varianteDe', e.target.value ? Number(e.target.value) : null)}>
              <option value="">Ninguno, es un producto aparte</option>
              {principales.filter((x) => x.id !== p?.id).map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nombre}
                </option>
              ))}
            </select>
          </Campo>
        </fieldset>
        {edita && (
          <div className="guardar" data-sucio={sucio || !p || undefined}>
            <p role="status">{mal ? <span className="error">{mal}</span> : sucio ? (cambios.length === 1 ? 'Un cambio sin guardar' : `${cambios.length} cambios sin guardar`) : p ? 'Todo guardado' : 'Llena lo que tengas; lo demás puede esperar.'}</p>
            <button type="button" className="b linea solo-chico" onClick={() => setPrevia(true)}>
              <Icono n="ver" /> <span>Ver cómo queda</span>
            </button>
            {(sucio || !p) && (
              <button type="submit" className="b principal" data-falta={!!f || undefined} aria-busy={va}>
                {f ? f[1] : p ? 'Guardar cambios' : 'Agregar producto'}
              </button>
            )}
          </div>
        )}
      </form>
      <aside className="previa" aria-label="Vista previa">
        <h2>Así se ve en la tienda</h2>
        <Vista v={v} />
        {p && base.activo && (
          <a className="b linea" href={pub(`/producto/${p.slug}`)} target="_blank" rel="noopener">
            <Icono n="tienda" /> Abrir en la tienda
          </a>
        )}
      </aside>
      {previa && (
        <Dialogo titulo="Así se ve en la tienda" alCerrar={() => setPrevia(false)}>
          <Vista v={v} />
          <button type="button" className="b linea" onClick={() => setPrevia(false)}>
            Seguir editando
          </button>
        </Dialogo>
      )}
      {guardia.destino && (
        <Dialogo titulo="Tienes cambios sin guardar" alCerrar={guardia.quedarse}>
          <p>Si sales ahora, {v.nombre.trim() || 'el producto'} se queda como estaba.</p>
          <div className="botones">
            <button
              type="button"
              className="b principal"
              aria-busy={va}
              onClick={async () => {
                if (f) {
                  guardia.quedarse()
                  return void setTimeout(guardar)
                }
                if (await guardar()) guardia.seguir()
                else guardia.quedarse()
              }}
            >
              {f ? f[1] : 'Guardar y salir'}
            </button>
            <button
              type="button"
              className="b linea"
              onClick={() => {
                setV(base)
                sessionStorage.removeItem(cajon)
                guardia.seguir()
              }}
            >
              Salir sin guardar
            </button>
          </div>
        </Dialogo>
      )}
    </div>
  )
}

function Campo({ titulo, nota, children }: { titulo: string; nota?: ReactNode; children: ReactNode }) {
  return (
    <label className="campo">
      <span>{titulo}</span>
      {children}
      {nota && <small className="nota">{nota}</small>}
    </label>
  )
}
const Consejo = () => <>Mejor no prometer que cura o quita algo. Di «apoya», «acompaña» o «ayuda a tu rutina».</>

function Vista({ v }: { v: Valores }) {
  const precio = cifra(v.precio)
  const hay = (cifra(v.stock, true) ?? 0) > 0
  const parrafos = useMemo(() => v.descripcion.split(/\n+/).filter(Boolean), [v.descripcion])
  return (
    <article className={`ficha-previa ${pared(v.linea)}`} data-oculta={!v.activo || undefined}>
      <span className="nicho">{v.fotoUrl ? <img src={v.fotoUrl} alt="" width={360} height={450} /> : <span className="sin-foto">Sin foto</span>}</span>
      <div>
        {!v.activo && <p className="seña">No se ve en la tienda</p>}
        <h3>{v.nombre.trim() || 'Nombre del producto'}</h3>
        {(v.presentacion || v.objetivo) && <p className="detalle">{[v.presentacion, v.objetivo].filter(Boolean).join('. ')}</p>}
        <p className="precio">{precio === null ? 'Sin precio' : pesos(precio * 100)}</p>
        <p className="falso-boton">{!v.ventaEnLinea ? 'Pedir por WhatsApp' : hay ? 'Agregar a la bolsa' : 'Agotado'}</p>
        {parrafos.map((t, k) => (
          <p key={k}>{t}</p>
        ))}
        {v.modoUso && (
          <p>
            <b>Modo de uso.</b> {v.modoUso}
          </p>
        )}
        {v.ingredientes && (
          <p>
            <b>Ingredientes.</b> {v.ingredientes}
          </p>
        )}
      </div>
    </article>
  )
}

export const Anuncia = () => null
