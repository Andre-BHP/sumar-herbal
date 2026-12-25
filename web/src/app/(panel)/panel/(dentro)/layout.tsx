import type { ReactNode } from 'react'
import { Navega, type Lugar } from '@/panel/cliente/Navega'
import { Vivo } from '@/panel/cliente/Vivo'
import { porAtender } from '@/panel/datos'
import { Marco } from '@/panel/Marco'
import { permite, sesion } from '@/panel/sesion'
import { ETIQUETA_ROL } from '@/payload/permisos'

export default async function Dentro({ children }: { children: ReactNode }) {
  const { payload, persona: p } = await sesion()
  // Sin sesión no se pinta nada del panel: la pantalla de adentro manda a Entrar.
  if (!p) return children
  const cuenta = await porAtender(payload)
  const principales: Lugar[] = [
    { a: '/panel', texto: 'Hoy', icono: 'hoy' },
    { a: '/panel/pedidos', texto: 'Pedidos', icono: 'pedidos', cuenta },
    { a: '/admin/collections/productos', texto: 'Productos', icono: 'productos' },
  ]
  const otros: Lugar[] = [
    { a: '/admin/collections/medios', texto: 'Fotos', icono: 'fotos' },
    ...(permite(p, 'clientes') ? [{ a: '/admin/collections/usuarios', texto: 'Clientes', icono: 'clientes' } as Lugar] : []),
    ...(permite(p, 'cupones') ? [{ a: '/admin/collections/cupones', texto: 'Cupones', icono: 'cupones' } as Lugar] : []),
    ...(permite(p, 'envio', 'editar') ? [{ a: '/admin/globals/envio', texto: 'Envíos', icono: 'envios' } as Lugar] : []),
    ...(permite(p, 'bitacora') ? [{ a: '/admin/collections/bitacora', texto: 'Bitácora', icono: 'bitacora' } as Lugar] : []),
  ]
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
      </Vivo>
    </Marco>
  )
}
