import type { Metadata } from 'next'
import { tarifas } from '@/panel/ajustes'
import { Envios } from '@/panel/cliente/Envios'
import { SinPermiso } from '@/panel/piezas'
import { enPanel, permite } from '@/panel/sesion'
import { ESTADOS_MX } from '@/payload/globales/envio'

export const metadata: Metadata = { title: 'Envíos' }

export default async function PaginaDeEnvios() {
  const { payload, persona } = await enPanel('/panel/envios')
  if (!permite(persona, 'envio', 'editar')) return <SinPermiso />
  return (
    <>
      <header className="cabeza">
        <h1>Envíos</h1>
        <p>Lo que se le cobra al cliente cuando hace su pedido.</p>
      </header>
      <Envios t={await tarifas(payload)} estados={ESTADOS_MX} />
    </>
  )
}
