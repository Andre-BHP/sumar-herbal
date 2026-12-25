/** La pantalla de entrada: la repisa de la tienda de un lado y el acceso del otro. */
import type { ReactNode } from 'react'
import { pub } from '@/tienda/ruta'

export const Puerta = ({ children }: { children: ReactNode }) => (
  <main className="entrada">
    <div className="muro" aria-hidden="true">
      <div className="repisa">
        <img src={pub('/img/patio/microdosis-relax.webp')} alt="" />
        <img src={pub('/img/patio/crema-corporal-humectante-250g.webp')} alt="" />
        <img src={pub('/img/patio/aromazen-lavanda-cbd.webp')} alt="" />
      </div>
    </div>
    <div className="puerta">
      <img className="logo" src={pub('/img/marca/logo-192.webp')} alt="" width={72} height={72} />
      <h1>
        <span>Sumar Herbal</span> Entrar al panel
      </h1>
      {children}
    </div>
  </main>
)
