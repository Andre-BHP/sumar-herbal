import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { rutasDemo } from '@/demo/panel/base'
import { ConDireccion, Pantalla } from '@/demo/panel/Pantalla'
import { Marco } from '@/panel/Marco'
import { Puerta } from '@/panel/Puerta'

export const dynamicParams = false
export const generateStaticParams = () => [...rutasDemo(), ['entrar'], ['etiquetas']].map((ruta) => ({ ruta }))

type Props = { params: Promise<{ ruta?: string[] }> }
const TITULOS: Record<string, string> = { pedidos: 'Pedidos', productos: 'Productos', fotos: 'Fotos', clientes: 'Clientes', cupones: 'Cupones', envios: 'Envíos', equipo: 'Equipo', bitacora: 'Bitácora', entrar: 'Entrar', etiquetas: 'Etiquetas de envío', pedido: 'Comprobante' }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [donde] = (await params).ruta ?? []
  return { title: donde ? TITULOS[donde] : { absolute: 'Hoy | Panel de Sumar Herbal' } }
}

export default async function PaginaDemo({ params }: Props) {
  const ruta = (await params).ruta ?? []
  if (ruta[0] === 'entrar')
    return (
      <Marco>
        <Puerta>
          <p>Demostración con datos inventados: aquí no hace falta cuenta.</p>
          <Link className="b principal" href="/panel">
            Entrar
          </Link>
        </Puerta>
      </Marco>
    )
  return (
    <Suspense fallback={<Pantalla ruta={ruta} q="" />}>
      <ConDireccion ruta={ruta} />
    </Suspense>
  )
}
