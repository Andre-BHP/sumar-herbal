/** La pantalla de entrada: una hoja revelada con tres productos y, del otro lado, el acceso. */
import type { ReactNode } from 'react'
import { HojaPedido } from '@/sol/HojaPedido'
import '@/sol/hoja.css'
import { pub } from '@/tienda/ruta'

const TRES = ['aromazen-lavanda-cbd', 'microdosis-relax', 'crema-corporal-humectante-250g'].map((slug) => ({ slug, cantidad: 1 }))

export const Puerta = ({ children }: { children: ReactNode }) => (
  <main className="entrada">
    <HojaPedido lineas={TRES} clase="muro" />
    <div className="puerta">
      <img className="logo" src={pub('/img/marca/logo-192.webp')} alt="" width={72} height={72} />
      <h1>
        <span>Sumar Herbal</span> Entrar al panel
      </h1>
      {children}
    </div>
  </main>
)
