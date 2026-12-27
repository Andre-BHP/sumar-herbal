import type { Metadata } from 'next'
import { paginaClientes } from '@/panel/catalogo'
import { Anuncia, Clientes } from '@/panel/cliente/Clientes'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: 'Clientes' }

async function Contenido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await searchParams
  const { payload, persona } = await enPanel('/panel/clientes')
  if (!permite(persona, 'clientes')) return <SinPermiso />
  const d = await paginaClientes(payload, { orden: s.ver === 'compran' ? 'compran' : 'recientes', pagina: Number(s.pagina) })
  return (
    <>
      <header className="cabeza">
        <h1>Clientes</h1>
      </header>
      <Clientes d={d} ahora={new Date().toISOString()} />
    </>
  )
}

export default function PaginaDeClientes(props: Parameters<typeof Contenido>[0]) {
  return (
    <>
      <Anuncia />
      <Contenido {...props} />
    </>
  )
}
