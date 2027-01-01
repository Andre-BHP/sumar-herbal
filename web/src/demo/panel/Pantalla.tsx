'use client'
/** Las pantallas reales del panel con los datos inventados de `base.ts`. */
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { ESTADOS_MX, LINEAS } from '@/comercio/tipos'
import { Bitacora, SECCIONES } from '@/panel/Bitacora'
import { Cliente } from '@/panel/Cliente'
import { Clientes } from '@/panel/cliente/Clientes'
import { Cupones } from '@/panel/cliente/Cupones'
import { Editor } from '@/panel/cliente/Editor'
import { Envios } from '@/panel/cliente/Envios'
import { Equipo } from '@/panel/cliente/Equipo'
import { Fotos } from '@/panel/cliente/Fotos'
import { Lista } from '@/panel/cliente/Lista'
import { Productos } from '@/panel/cliente/Productos'
import { Hoy } from '@/panel/Hoy'
import { Icono } from '@/panel/Icono'
import { Comprobante } from '@/panel/impresion/Comprobante'
import { Etiqueta } from '@/panel/impresion/Etiqueta'
import { Imprimir } from '@/panel/impresion/Imprimir'
import s from '@/panel/impresion/impresion.module.css'
import { Pedido } from '@/panel/Pedido'
import { Vacio } from '@/panel/piezas'
import { VISTAS, type FiltroProductos } from '@/panel/tipos'
import * as b from './base'

/**
 * Lo que va después de «?» se lee en un componente aparte: useSearchParams obliga a React a tirar lo que ya estaba pintado y volverlo a
 * hacer, y un toque que cayera en ese momento se perdía.
 */
function Direccion({ alCambiar }: { alCambiar: (q: string) => void }) {
  const q = useSearchParams().toString()
  useLayoutEffect(() => alCambiar(q), [q, alCambiar])
  return null
}

export function Pantalla({ ruta }: { ruta: string[] }) {
  const [q, setQ] = useState('')
  const v = useSyncExternalStore(b.suscribe, b.cual, () => 0)
  const [donde, id] = ruta
  // Los datos se vuelven a leer solo cuando cambia algo: las listas los comparan por referencia.
  const pantalla = useMemo(() => pinta(donde, id, new URLSearchParams(q)), [donde, id, q, v])
  return (
    <>
      <Suspense>
        <Direccion alCambiar={setQ} />
      </Suspense>
      {pantalla}
    </>
  )
}

const elige = <T extends string>(l: readonly T[], x: string | null, si: T): T => l.find((y) => y === x) ?? si
const NoEsta = ({ que, a, ver }: { que: string; a: string; ver: string }) => (
  <Vacio titulo={que} accion={<Link className="b linea" href={a}>{ver}</Link>}>
    Al recargar la página la demostración vuelve a empezar.
  </Vacio>
)

function pinta(donde: string | undefined, id: string | undefined, p: URLSearchParams) {
  const pagina = Number(p.get('pagina'))
  switch (donde) {
    case undefined:
      return <Hoy d={b.datosHoy()} habitual={b.paqueteriaHabitual()} ahora={b.hora()} rol={b.YO.rol} />
    case 'pedidos': {
      if (id) {
        const x = b.detallePedido(Number(id))
        return x ? <Pedido key={x.id} p={x} rol={b.YO.rol} habitual={b.paqueteriaHabitual()} /> : <NoEsta que="Ese pedido no existe" a="/panel/pedidos?ver=todos" ver="Ver todos los pedidos" />
      }
      return (
        <>
          <header className="cabeza">
            <h1>Pedidos</h1>
          </header>
          <Lista d={b.paginaPedidos({ vista: elige(VISTAS, p.get('ver'), 'preparar'), pagina })} ahora={b.hora()} />
        </>
      )
    }
    case 'productos': {
      if (id) {
        const x = id === 'nuevo' ? null : b.fichaProducto(Number(id))
        if (id !== 'nuevo' && !x) return <NoEsta que="Ese producto ya no está" a="/panel/productos" ver="Ver todos los productos" />
        return (
          <>
            <header className="cabeza">
              <Link className="vuelve" href="/panel/productos">
                <Icono n="atras" /> Productos
              </Link>
              <h1>{x?.nombre ?? 'Nuevo producto'}</h1>
            </header>
            <Editor key={x?.id ?? 'nuevo'} p={x} principales={b.principales()} edita />
          </>
        )
      }
      return (
        <>
          <header className="cabeza con-accion">
            <h1>Productos</h1>
            <Link className="b principal" href="/panel/productos/nuevo">
              <Icono n="agrega" /> Nuevo producto
            </Link>
          </header>
          <Productos d={b.paginaProductos({ filtro: elige<FiltroProductos>(['todos', 'poco', 'incompletos', ...LINEAS], p.get('ver'), 'todos'), pagina })} forma="vitrina" edita />
        </>
      )
    }
    case 'fotos': {
      const linea = elige(LINEAS, p.get('ver'), LINEAS[0])
      return (
        <>
          <header className="cabeza">
            <h1>Fotos</h1>
            <p>Cambia la foto de cada producto y acomoda la vitrina como quieres que se vea en la tienda.</p>
          </header>
          <Fotos key={linea} linea={linea} filas={b.vitrina(linea)} edita />
        </>
      )
    }
    case 'clientes': {
      if (id) {
        const c = b.detalleCliente(id)
        return c ? <Cliente c={c} ahora={b.hora()} /> : <NoEsta que="No encontramos a ese cliente" a="/panel/clientes" ver="Ver todos los clientes" />
      }
      return (
        <>
          <header className="cabeza">
            <h1>Clientes</h1>
          </header>
          <Clientes d={b.paginaClientes({ orden: p.get('ver') === 'compran' ? 'compran' : 'recientes', pagina })} ahora={b.hora()} />
        </>
      )
    }
    case 'cupones':
      return <Cupones l={b.listaCupones()} edita ahora={b.hora()} />
    case 'envios':
      return (
        <>
          <header className="cabeza">
            <h1>Envíos</h1>
            <p>Lo que se le cobra al cliente cuando hace su pedido.</p>
          </header>
          <Envios t={b.tarifas()} estados={ESTADOS_MX} />
        </>
      )
    case 'equipo':
      return <Equipo l={b.equipo()} yo={b.YO.id} ahora={b.hora()} />
    case 'bitacora': {
      const quien = Number(p.get('quien')) || null
      const de = SECCIONES.find(([x]) => x === p.get('de'))?.[0] ?? null
      return (
        <>
          <header className="cabeza">
            <h1>Bitácora</h1>
            <p>Quién hizo qué y cuándo. Nadie puede editarla ni borrarla.</p>
          </header>
          <Bitacora key={`${quien}-${de}`} d={b.bitacora({ quien, de, pagina })} />
        </>
      )
    }
    case 'etiquetas': {
      const l = (p.get('ids') ?? '').split(',').flatMap((x) => b.detallePedido(Number(x)) ?? [])
      return (
        <main className={s.hoja}>
          <h1 className={s.oculto}>Etiquetas de envío</h1>
          <Imprimir />
          {l.map((x) => (
            <Etiqueta key={x.id} p={x} habitual={b.paqueteriaHabitual()} />
          ))}
        </main>
      )
    }
    case 'pedido': {
      const x = b.detallePedido(Number(id))
      return <main className={s.hoja}>{x && (<><Imprimir /><Comprobante p={x} /></>)}</main>
    }
  }
  return null
}
