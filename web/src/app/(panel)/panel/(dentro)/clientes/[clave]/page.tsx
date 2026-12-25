import type { Metadata } from 'next'
import Link from 'next/link'
import { detalleCliente } from '@/panel/catalogo'
import { Cliente } from '@/panel/Cliente'
import { SinPermiso, Vacio } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'

export const metadata: Metadata = { title: 'Cliente' }

export default async function PaginaDeCliente({ params }: { params: Promise<{ clave: string }> }) {
  const { clave } = await params
  const bien = /^[cp]\d{1,9}$/.test(clave)
  const { payload, persona } = await enPanel(bien ? `/panel/clientes/${clave}` : '/panel/clientes')
  if (!permite(persona, 'clientes')) return <SinPermiso />
  const c = bien ? await detalleCliente(payload, clave) : null
  if (!c)
    return (
      <Vacio titulo="No encontramos a ese cliente" accion={<Link className="b linea" href="/panel/clientes">Ver todos los clientes</Link>}>
        La dirección puede estar incompleta.
      </Vacio>
    )
  return <Cliente c={c} ahora={new Date().toISOString()} />
}
