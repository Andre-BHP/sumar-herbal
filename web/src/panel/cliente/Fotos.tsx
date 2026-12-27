'use client'
/** Las fotos de cada línea en el orden de la tienda: se cambian aquí mismo y se acomodan arrastrando o con botones. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { LINEAS } from '@/comercio/tipos'
import { pedir, type Fallo } from '../api'
import { Icono } from '../Icono'
import { mini, pared, Vacio } from '../piezas'
import type { FilaProducto, Linea } from '../tipos'
import { CambiaFoto } from './CambiaFoto'
import type { Subida } from './foto'
import { useSinGuardar } from './useSinGuardar'
import { Dialogo } from './Dialogo'
import { useVivo } from './Vivo'

export function Fotos({ linea, filas, edita }: { linea: Linea; filas: FilaProducto[]; edita: boolean }) {
  const router = useRouter()
  const { avisar, hacer } = useVivo()
  const [orden, setOrden] = useState(() => filas.map((p) => p.id))
  const [nuevas, setNuevas] = useState<Record<number, Subida>>({})
  const [lleva, setLleva] = useState<number | null>(null)
  const [dice, setDice] = useState('')
  const [va, setVa] = useState(false)
  const lista = useRef<HTMLUListElement>(null)
  const original = filas.map((p) => p.id).join()
  useEffect(() => setOrden(original ? original.split(',').map(Number) : []), [original])
  const sucio = orden.join() !== original
  const guardia = useSinGuardar(sucio)
  const de = new Map(filas.map((p) => [p.id, p]))

  const mover = (id: number, a: number, avisa = true) => {
    const k = orden.indexOf(id)
    if (a < 0 || a >= orden.length || k === a) return
    const n = orden.filter((x) => x !== id)
    n.splice(a, 0, id)
    setOrden(n)
    if (avisa) setDice(`${de.get(id)!.nombre} quedó en el lugar ${a + 1} de ${n.length}`)
  }
  const ponerFoto = async (p: FilaProducto, s: Subida, deshace = false) => {
    const antes = { id: nuevas[p.id]?.id ?? p.fotoId, foto: nuevas[p.id]?.foto ?? p.foto }
    await hacer(() => pedir('/api/panel/productos/guardar', { id: p.id, version: null, datos: { foto: s.id } }))
    setNuevas((n) => ({ ...n, [p.id]: s }))
    router.refresh()
    if (deshace) avisar(`${p.nombre} volvió a su foto de antes`)
    else
      avisar(
        `${p.nombre} ya tiene su foto nueva`,
        false,
        antes.id ? { texto: 'Deshacer', al: () => void ponerFoto(p, { id: antes.id!, foto: antes.foto! }, true).catch((e: Fallo) => avisar(`No se pudo deshacer. ${e.message}`, true)) } : undefined,
      )
  }
  const guardar = async (): Promise<boolean> => {
    if (va) return false
    setVa(true)
    try {
      await hacer(() => pedir('/api/panel/productos/orden', { linea, ids: orden }))
      avisar(`${linea} ya se ve en este orden en la tienda`)
      router.refresh()
      return true
    } catch (e) {
      avisar(`El orden no se guardó. ${(e as Fallo).message}`, true, { texto: 'Reintentar', al: () => void guardar() })
      return false
    } finally {
      setVa(false)
    }
  }
  /** Al arrastrar, el frasco toma el lugar de donde va el dedo; cerca de la orilla la página se desplaza. */
  const arrastra = (e: React.PointerEvent, id: number) => {
    if (e.button) return
    e.preventDefault()
    const asa = e.currentTarget as HTMLElement
    asa.setPointerCapture(e.pointerId)
    setLleva(id)
    let punto = { x: e.clientX, y: e.clientY }
    let vivo = true
    const busca = () => {
      const li = document.elementsFromPoint(punto.x, punto.y).find((n) => n instanceof HTMLLIElement && n.dataset.id) as HTMLLIElement | undefined
      const otro = li && Number(li.dataset.id)
      if (!otro || otro === id) return
      setOrden((l) => {
        const a = l.indexOf(otro)
        const n = l.filter((x) => x !== id)
        n.splice(a, 0, id)
        return n
      })
    }
    const cuadro = () => {
      if (!vivo) return
      const d = punto.y < 90 ? -10 : punto.y > innerHeight - 130 ? 10 : 0
      if (d) {
        scrollBy(0, d)
        busca()
      }
      requestAnimationFrame(cuadro)
    }
    requestAnimationFrame(cuadro)
    const mueve = (x: PointerEvent) => {
      punto = { x: x.clientX, y: x.clientY }
      busca()
    }
    const fin = () => {
      vivo = false
      setLleva(null)
      asa.removeEventListener('pointermove', mueve)
      asa.removeEventListener('pointerup', fin)
      asa.removeEventListener('pointercancel', fin)
    }
    asa.addEventListener('pointermove', mueve)
    asa.addEventListener('pointerup', fin)
    asa.addEventListener('pointercancel', fin)
  }

  return (
    <div className="fotos">
      <nav className="vistas" aria-label="Líneas">
        {LINEAS.map((l) => (
          <Link key={l} href={`/panel/fotos?ver=${encodeURIComponent(l)}`} aria-current={l === linea ? 'page' : undefined}>
            {l}
          </Link>
        ))}
      </nav>
      <p className="oculto" role="status">
        {dice}
      </p>
      {!filas.length ? (
        <Vacio titulo={`Todavía no hay productos en ${linea}`}>Cuando agregues uno, aquí le pones su foto y su lugar en la vitrina.</Vacio>
      ) : (
        <ul ref={lista} className={`estante ordenable ${pared(linea)}`}>
          {orden.map((id, k) => {
            const p = de.get(id)
            if (!p) return null
            const foto = nuevas[id]?.foto ?? p.foto
            return (
              <li key={id} data-id={id} className={lleva === id ? 'pieza en-mano' : 'pieza'}>
                <span className="nicho">
                  {foto ? <img src={nuevas[id] ? foto : mini(foto, 256)} alt="" width={256} height={320} loading="lazy" decoding="async" draggable={false} /> : <span className="sin-foto">Sin foto</span>}
                  {edita && filas.length > 1 && (
                    <span className="asa" aria-hidden="true" title="Arrastra para acomodar" onPointerDown={(e) => arrastra(e, id)}>
                      <Icono n="mueve" />
                    </span>
                  )}
                </span>
                <div className="pieza-texto">
                  <Link href={`/panel/productos/${id}`} className="nombre">
                    {p.nombre}
                  </Link>
                  {!p.activo && <span className="seña">No se ve en la tienda</span>}
                </div>
                {edita && (
                  <div className="pieza-botones">
                    <CambiaFoto nombre={p.nombre} slug={p.slug} tiene={!!foto} clase="b linea chico" alListo={(s) => ponerFoto(p, s)} />
                    <button type="button" className="b linea redondo" disabled={k === 0} aria-label={`Mover ${p.nombre} un lugar antes`} onClick={() => mover(id, k - 1)}>
                      <Icono n="atras" />
                    </button>
                    <button type="button" className="b linea redondo" disabled={k === orden.length - 1} aria-label={`Mover ${p.nombre} un lugar después`} onClick={() => mover(id, k + 1)}>
                      <Icono n="adelante" />
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {sucio && (
        <div className="seleccion" role="region" aria-label="Orden sin guardar">
          <p>Cambiaste el orden de {linea}</p>
          <button type="button" className="b linea" onClick={() => setOrden(filas.map((p) => p.id))}>
            Dejarlo como estaba
          </button>
          <button type="button" className="b principal" aria-busy={va} onClick={() => void guardar()}>
            Guardar el orden
          </button>
        </div>
      )}
      {guardia.destino && (
        <Dialogo titulo="El orden nuevo no se ha guardado" alCerrar={guardia.quedarse}>
          <p>Si sales ahora, {linea} se queda en el orden de antes.</p>
          <div className="botones">
            <button type="button" className="b principal" aria-busy={va} onClick={async () => ((await guardar()) ? guardia.seguir() : guardia.quedarse())}>
              Guardar y salir
            </button>
            <button type="button" className="b linea" onClick={guardia.seguir}>
              Salir sin guardar
            </button>
          </div>
        </Dialogo>
      )}
    </div>
  )
}

export const Anuncia = () => null
