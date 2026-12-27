import type { Metadata } from 'next'
import Link from 'next/link'
import { fichaProducto, principales } from '@/panel/catalogo'
import { Anuncia, Editor } from '@/panel/cliente/Editor'
import { Icono } from '@/panel/Icono'
import { SinPermiso, Vacio } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: 'Producto' }

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const nuevo = id === 'nuevo'
  const n = /^\d{1,9}$/.test(id) ? Number(id) : 0
  const { payload, persona } = await enPanel(nuevo || n ? `/panel/productos/${id}` : '/panel/productos')
  if (!permite(persona, 'productos', nuevo ? 'crear' : 'leer')) return <SinPermiso />
  const [p, l] = await Promise.all([n ? fichaProducto(payload, n) : null, principales(payload)])
  if (!nuevo && !p)
    return (
      <Vacio titulo="Ese producto ya no está" accion={<Link className="b linea" href="/panel/productos">Ver todos los productos</Link>}>
        Puede que alguien lo haya borrado o que la dirección esté incompleta.
      </Vacio>
    )
  return (
    <>
      <header className="cabeza">
        <Link className="vuelve" href="/panel/productos">
          <Icono n="atras" /> Productos
        </Link>
        <h1>{p?.nombre ?? 'Nuevo producto'}</h1>
      </header>
      <Editor key={p?.id ?? 'nuevo'} p={p} principales={l} edita={permite(persona, 'productos', nuevo ? 'crear' : 'editar')} />
    </>
  )
}

export default function PaginaDeProducto(props: Parameters<typeof Contenido>[0]) {
  return (
    <>
      <Anuncia />
      <Contenido {...props} />
    </>
  )
}
