import type { Metadata } from 'next'
import { cache } from 'react'
import { Anuncia } from '@/panel/cliente/Pedido'
import { detallePedido, paqueteriaHabitual } from '@/panel/datos'
import { Pedido } from '@/panel/Pedido'
import { SinPermiso, Vacio } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

const leer = cache(async (id: string) => {
  const { payload, persona } = await enPanel(`/panel/pedidos/${/^\d+$/.test(id) ? id : ''}`)
  if (!permite(persona, 'pedidos')) return { persona, p: undefined, habitual: '' }
  const n = /^\d{1,9}$/.test(id) ? Number(id) : 0
  const [p, habitual] = await Promise.all([n ? detallePedido(payload, n, { pago: permite(persona, 'pagos') }) : null, paqueteriaHabitual(payload)])
  return { persona, p, habitual }
})

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { p } = await leer((await params).id)
  return { title: p ? `Pedido ${p.folio}` : 'Pedido' }
}

async function Contenido({ params }: Props) {
  const { persona, p, habitual } = await leer((await params).id)
  if (p === undefined) return <SinPermiso />
  if (!p)
    return (
      <Vacio titulo="Ese pedido no existe" accion={<a className="b linea" href="/panel/pedidos?ver=todos">Ver todos los pedidos</a>}>
        Revisa la dirección o búscalo por folio, nombre o teléfono.
      </Vacio>
    )
  return <Pedido key={p.id} p={p} rol={persona.rol} habitual={habitual} />
}

export default function PaginaPedido(props: Parameters<typeof Contenido>[0]) {
  return (
    <>
      <Anuncia />
      <Contenido {...props} />
    </>
  )
}
