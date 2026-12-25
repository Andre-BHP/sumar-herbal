import type { Metadata } from 'next'
import { Lista } from '@/panel/cliente/Lista'
import { paginaPedidos } from '@/panel/datos'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'
import { VISTAS, type Vista } from '@/panel/tipos'

export const metadata: Metadata = { title: 'Pedidos' }

const uno = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v)

export default async function PaginaPedidos({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await searchParams
  const aqui = new URLSearchParams(['ver', 'q', 'pagina'].flatMap((k) => (uno(s[k]) ? [[k, uno(s[k])!]] : []))).toString()
  const { payload, persona } = await enPanel(`/panel/pedidos${aqui && '?' + aqui}`)
  if (!permite(persona, 'pedidos')) return <SinPermiso />
  const ver = uno(s.ver) as Vista
  const d = await paginaPedidos(payload, { vista: VISTAS.includes(ver) ? ver : 'preparar', q: uno(s.q), pagina: Number(uno(s.pagina)) })
  return (
    <>
      <header className="cabeza">
        <h1>Pedidos</h1>
      </header>
      <Lista d={d} ahora={new Date().toISOString()} />
    </>
  )
}
