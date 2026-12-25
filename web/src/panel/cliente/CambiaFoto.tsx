'use client'
/** Elegir una foto (o tomarla con el teléfono), acomodarla en el marco y subirla viendo cuánto falta. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Icono } from '../Icono'
import { Dialogo } from './Dialogo'
import { subirFoto, type Subida } from './foto'
import { useVivo } from './Vivo'

const ANCHO = 1200
const ALTO = 1500
type Pos = { x: number; y: number; z: number; giro: number }

export function CambiaFoto({ nombre, slug, tiene, clase = 'b linea', alListo }: { nombre: string; slug: string; tiene: boolean; clase?: string; alListo: (s: Subida) => void | Promise<unknown> }) {
  const [imagen, setImagen] = useState<{ bmp: ImageBitmap; calada: boolean } | null>(null)
  const { avisar } = useVivo()
  const cierra = useCallback(() => {
    setImagen((i) => {
      i?.bmp.close()
      return null
    })
  }, [])
  return (
    <>
      <label className={`${clase} elige-foto`}>
        <Icono n="fotos" /> <span>{tiene ? 'Cambiar foto' : 'Poner foto'}</span>
        <span className="oculto"> de {nombre || 'este producto'}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="oculto"
          onChange={async (e) => {
            const a = e.target.files?.[0]
            e.target.value = ''
            if (!a) return
            try {
              setImagen({ bmp: await createImageBitmap(a, { imageOrientation: 'from-image' }), calada: a.type !== 'image/jpeg' })
            } catch {
              avisar('Ese archivo no se pudo abrir. Usa una foto JPG, PNG o WebP.', true)
            }
          }}
        />
      </label>
      {imagen && <Recorte {...imagen} nombre={nombre} slug={slug} alCerrar={cierra} alListo={alListo} />}
    </>
  )
}

function Recorte({ bmp, calada, nombre, slug, alCerrar, alListo }: { bmp: ImageBitmap; calada: boolean; nombre: string; slug: string; alCerrar: () => void; alListo: (s: Subida) => void | Promise<unknown> }) {
  const { hacer } = useVivo()
  const lienzo = useRef<HTMLCanvasElement>(null)
  const dedos = useRef(new Map<number, { x: number; y: number }>())
  // Medidas con el giro puesto: «cabe» la enseña entera y «llena» cubre el marco sin huecos.
  const lados = (g: number) => (g % 2 ? [bmp.height, bmp.width] : [bmp.width, bmp.height])
  const cabe = (g: number) => Math.min(ANCHO / lados(g)[0], ALTO / lados(g)[1])
  const llena = (g: number) => Math.max(ANCHO / lados(g)[0], ALTO / lados(g)[1]) / cabe(g)
  const [p, setP] = useState<Pos>(() => ({ x: 0, y: 0, z: calada ? 1 : llena(0), giro: 0 }))
  const [avance, setAvance] = useState<number | null>(null)
  const [mal, setMal] = useState('')

  const dentro = (q: Pos): Pos => {
    const z = Math.min(5, Math.max(1, q.z))
    const [w, h] = lados(q.giro)
    const e = cabe(q.giro) * z
    const mx = Math.abs(w * e - ANCHO) / 2
    const my = Math.abs(h * e - ALTO) / 2
    return { ...q, z, x: Math.min(mx, Math.max(-mx, q.x)), y: Math.min(my, Math.max(-my, q.y)) }
  }
  const pinta = (c: HTMLCanvasElement) => {
    const k = c.getContext('2d')!
    k.setTransform(1, 0, 0, 1, 0, 0)
    k.clearRect(0, 0, ANCHO, ALTO)
    k.imageSmoothingQuality = 'high'
    k.translate(ANCHO / 2 + p.x, ALTO / 2 + p.y)
    k.rotate((p.giro * Math.PI) / 2)
    const e = cabe(p.giro) * p.z
    k.drawImage(bmp, (-bmp.width * e) / 2, (-bmp.height * e) / 2, bmp.width * e, bmp.height * e)
  }
  useEffect(() => {
    if (lienzo.current) pinta(lienzo.current)
  })
  const mueve = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const antes = dedos.current.get(e.pointerId)
    if (!antes || avance !== null) return
    const k = ANCHO / e.currentTarget.getBoundingClientRect().width
    const otro = [...dedos.current].find(([id]) => id !== e.pointerId)?.[1]
    const ahora = { x: e.clientX, y: e.clientY }
    const zoom = otro ? Math.hypot(ahora.x - otro.x, ahora.y - otro.y) / Math.max(1, Math.hypot(antes.x - otro.x, antes.y - otro.y)) : 1
    const parte = otro ? 0.5 : 1
    dedos.current.set(e.pointerId, ahora)
    setP((q) => dentro({ ...q, z: q.z * zoom, x: q.x * zoom + (ahora.x - antes.x) * k * parte, y: q.y * zoom + (ahora.y - antes.y) * k * parte }))
  }
  const suelta = (e: React.PointerEvent) => dedos.current.delete(e.pointerId)

  const guardar = async () => {
    if (avance !== null) return
    setMal('')
    setAvance(0)
    try {
      const blob = (t: string) => new Promise<Blob | null>((k) => lienzo.current!.toBlob(k, t, 0.9))
      // Safari no escribe WebP y entrega PNG; sirve igual porque el servidor la vuelve a comprimir.
      const archivo = await blob('image/webp')
      if (!archivo) throw new Error('La foto no se pudo preparar. Intenta con otra.')
      const s = await hacer(() => subirFoto(archivo, nombre, slug, setAvance))
      await alListo(s)
      alCerrar()
    } catch (e) {
      setAvance(null)
      setMal((e as Error).message === 'No hay conexión' ? 'No hay conexión. La foto sigue aquí: intenta otra vez.' : (e as Error).message)
    }
  }
  const paso = (x: number, y: number) => setP((q) => dentro({ ...q, x: q.x + x, y: q.y + y }))
  return (
    <Dialogo titulo="Acomoda la foto" alCerrar={() => avance === null && alCerrar()}>
      <canvas
        ref={lienzo}
        width={ANCHO}
        height={ALTO}
        className="recorte"
        tabIndex={0}
        role="img"
        aria-label={`Foto de ${nombre || 'el producto'}. Muévela con las flechas.`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onPointerMove={mueve}
        onPointerUp={suelta}
        onPointerCancel={suelta}
        onKeyDown={(e) => {
          const d = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[e.key]
          if (!d || avance !== null) return
          e.preventDefault()
          paso(d[0], d[1])
        }}
      />
      {avance === null ? (
        <>
          <div className="recorte-controles">
            <label className="campo">
              <span>Acercar</span>
              <input type="range" min={1} max={5} step={0.01} value={p.z} onChange={(e) => setP((q) => dentro({ ...q, z: Number(e.target.value) }))} />
            </label>
            <button type="button" className="b linea" onClick={() => setP((q) => ({ x: 0, y: 0, giro: (q.giro + 1) % 4, z: calada ? 1 : llena((q.giro + 1) % 4) }))}>
              <Icono n="gira" /> Girar
            </button>
          </div>
          <p className="nota">Arrástrala para centrar el frasco. Se ve mejor con el fondo liso.</p>
        </>
      ) : (
        <div className="avance" role="status">
          <p>{avance < 1 ? `Subiendo la foto: ${Math.round(avance * 100)} %` : 'Ya llegó. La estamos acomodando…'}</p>
          <progress max={1} value={avance < 1 ? avance : undefined} aria-label="Avance de la subida" />
        </div>
      )}
      <p className="error" role="alert">
        {mal}
      </p>
      <div className="botones">
        <button type="button" className="b principal" aria-busy={avance !== null} onClick={guardar}>
          {mal ? 'Intentar otra vez' : 'Usar esta foto'}
        </button>
        <button type="button" className="b linea" disabled={avance !== null} onClick={alCerrar}>
          Cancelar
        </button>
      </div>
    </Dialogo>
  )
}
