import type { Metadata } from 'next'
import { LINEAS } from '@/comercio/tipos'
import { vitrina } from '@/panel/catalogo'
import { Anuncia, Fotos } from '@/panel/cliente/Fotos'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: 'Fotos' }

async function Contenido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { ver } = await searchParams
  const linea = LINEAS.find((l) => l === (Array.isArray(ver) ? ver[0] : ver)) ?? LINEAS[0]
  const { payload, persona } = await enPanel(`/panel/fotos?ver=${encodeURIComponent(linea)}`)
  if (!permite(persona, 'productos')) return <SinPermiso />
  const edita = permite(persona, 'productos', 'editar')
  return (
    <>
      <header className="cabeza">
        <h1>Fotos</h1>
        <p>{edita ? 'Cambia la foto de cada producto y acomoda la vitrina como quieres que se vea en la tienda.' : 'Así va la vitrina de la tienda.'}</p>
      </header>
      <Fotos key={linea} linea={linea} filas={await vitrina(payload, linea)} edita={edita} />
    </>
  )
}

export default function PaginaDeFotos(props: Parameters<typeof Contenido>[0]) {
  return (
    <>
      <Anuncia />
      <Contenido {...props} />
    </>
  )
}
