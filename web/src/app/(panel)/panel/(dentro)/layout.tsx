import type { ReactNode } from 'react'
import { Abre } from '@/panel/cliente/Abre'
import { Navega } from '@/panel/cliente/Navega'
import { Vivo } from '@/panel/cliente/Vivo'
import { porAtender } from '@/panel/datos'
import { lugares } from '@/panel/lugares'
import { Marco } from '@/panel/Marco'
import { permite, sesion } from '@/panel/sesion'
import { ETIQUETA_ROL } from '@/payload/permisos'

export default async function Dentro({ children }: { children: ReactNode }) {
  const { payload, persona: p } = await sesion()
  // Sin sesión no se pinta nada del panel: la pantalla de adentro manda a Entrar.
  if (!p) return children
  const { principales, otros, acciones } = lugares(p.rol, await porAtender(payload))
  return (
    <Marco>
      <a className="salto" href="#contenido">
        Saltar al contenido
      </a>
      <Vivo>
        <div className="panel">
          <Navega principales={principales} otros={otros} nombre={p.nombre} rol={ETIQUETA_ROL[p.rol]} avanzado={p.rol === 'admin'} />
          <main id="contenido" tabIndex={-1}>
            {children}
          </main>
        </div>
        <Abre acciones={acciones} clientes={permite(p, 'clientes')} />
      </Vivo>
    </Marco>
  )
}
