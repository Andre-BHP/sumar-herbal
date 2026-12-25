import type { Metadata } from 'next'
import { bitacora } from '@/panel/ajustes'
import { Bitacora, SECCIONES } from '@/panel/Bitacora'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: 'Bitácora' }

const uno = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v)

export default async function PaginaDeBitacora({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await searchParams
  const { payload, persona } = await enPanel('/panel/bitacora')
  if (!permite(persona, 'bitacora')) return <SinPermiso />
  const quien = Number(uno(s.quien))
  const de = SECCIONES.find(([v]) => v === uno(s.de))?.[0]
  const d = await bitacora(payload, { quien: Number.isSafeInteger(quien) && quien > 0 ? quien : null, de, pagina: Number(uno(s.pagina)) })
  return (
    <>
      <header className="cabeza">
        <h1>Bitácora</h1>
        <p>Quién hizo qué y cuándo. Nadie puede editarla ni borrarla.</p>
      </header>
      <Bitacora key={`${quien}-${de}`} d={d} />
    </>
  )
}
