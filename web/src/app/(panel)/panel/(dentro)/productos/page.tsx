import type { Metadata } from 'next'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { LINEAS } from '@/comercio/tipos'
import { paginaProductos } from '@/panel/catalogo'
import { Anuncia, Productos } from '@/panel/cliente/Productos'
import { Icono } from '@/panel/Icono'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'
import type { FiltroProductos } from '@/panel/tipos'

export const metadata: Metadata = { title: 'Productos' }

const FILTROS: string[] = ['todos', 'poco', 'incompletos', ...LINEAS]
const uno = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v)

async function Contenido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await searchParams
  const ver = uno(s.ver) ?? ''
  const filtro = (FILTROS.includes(ver) ? ver : 'todos') as FiltroProductos
  const { payload, persona } = await enPanel(filtro === 'todos' ? '/panel/productos' : `/panel/productos?ver=${encodeURIComponent(filtro)}`)
  if (!permite(persona, 'productos')) return <SinPermiso />
  const d = await paginaProductos(payload, { filtro, pagina: Number(uno(s.pagina)) })
  const forma = (await cookies()).get('sumar-forma')?.value === 'lista' ? 'lista' : 'vitrina'
  return (
    <>
      <header className="cabeza con-accion">
        <h1>Productos</h1>
        {permite(persona, 'productos', 'crear') && (
          <Link className="b principal" href="/panel/productos/nuevo">
            <Icono n="agrega" /> Nuevo producto
          </Link>
        )}
      </header>
      <Productos d={d} forma={forma} edita={permite(persona, 'productos', 'editar')} />
    </>
  )
}

export default function PaginaDeProductos(props: Parameters<typeof Contenido>[0]) {
  return (
    <>
      <Anuncia />
      <Contenido {...props} />
    </>
  )
}
