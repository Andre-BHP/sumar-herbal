import type { Metadata } from 'next'
import { Anuncia, Lista } from '@/panel/cliente/Lista'
import { paginaPedidos } from '@/panel/datos'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'
import { VISTAS, type Vista } from '@/panel/tipos'

export const metadata: Metadata = { title: 'Pedidos' }

const uno = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v)

async function Contenido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await searchParams
  const aqui = new URLSearchParams(['ver', 'pagina'].flatMap((k) => (uno(s[k]) ? [[k, uno(s[k])!]] : []))).toString()
  const { payload, persona } = await enPanel(`/panel/pedidos${aqui && '?' + aqui}`)
  if (!permite(persona, 'pedidos')) return <SinPermiso />
  const ver = uno(s.ver) as Vista
  const d = await paginaPedidos(payload, { vista: VISTAS.includes(ver) ? ver : 'preparar', pagina: Number(uno(s.pagina)) })
  return (
    <>
      <header className="cabeza">
        <h1>Pedidos</h1>
      </header>
      <Lista d={d} ahora={new Date().toISOString()} />
    </>
  )
}

export default function PaginaPedidos(props: Parameters<typeof Contenido>[0]) {
  return (
    <>
      <Anuncia />
      <Contenido {...props} />
    </>
  )
}
