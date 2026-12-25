import type { ReactNode } from 'react'
import { Abre, type Accion } from '@/panel/cliente/Abre'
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
    { a: '/panel/productos', texto: 'Productos', icono: 'productos' },
  ]
  const otros: Lugar[] = [
    { a: '/panel/fotos', texto: 'Fotos', icono: 'fotos' },
    ...(permite(p, 'clientes') ? [{ a: '/panel/clientes', texto: 'Clientes', icono: 'clientes' } as Lugar] : []),
    ...(permite(p, 'cupones') ? [{ a: '/panel/cupones', texto: 'Cupones', icono: 'cupones' } as Lugar] : []),
    ...(permite(p, 'envio', 'editar') ? [{ a: '/panel/envios', texto: 'Envíos', icono: 'envios' } as Lugar] : []),
    ...(permite(p, 'personal') ? [{ a: '/panel/equipo', texto: 'Equipo', icono: 'equipo' } as Lugar] : []),
    ...(permite(p, 'bitacora') ? [{ a: '/panel/bitacora', texto: 'Bitácora', icono: 'bitacora' } as Lugar] : []),
  ]
  const acciones: Accion[] = [
    { a: '/panel/pedidos?ver=preparar', texto: 'Pedidos por preparar', icono: 'pedidos', dice: 'pendientes surtir empacar' },
    { a: '/panel/pedidos?ver=enviar', texto: 'Pedidos por enviar', icono: 'envios', dice: 'guia paqueteria' },
    ...(permite(p, 'productos', 'crear') ? [{ a: '/panel/productos/nuevo', texto: 'Agregar un producto', icono: 'agrega', dice: 'nuevo crear' } as Accion] : []),
    { a: '/panel/productos?ver=poco', texto: 'Productos que se están acabando', icono: 'productos', dice: 'existencias stock inventario agotado' },
    { a: '/panel/productos?ver=incompletos', texto: 'Fichas incompletas', icono: 'productos', dice: 'falta ingredientes presentacion' },
    ...(permite(p, 'pedidos', 'exportar') ? [{ a: '/api/tienda/admin/exportar?tipo=pedidos', texto: 'Descargar los pedidos en Excel', icono: 'bitacora', dice: 'exportar reporte' } as Accion] : []),
    ...[...principales, ...otros].map((l) => ({ a: l.a, texto: l.texto, icono: l.icono })),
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
        <Abre acciones={acciones} clientes={permite(p, 'clientes')} />
      </Vivo>
    </Marco>
  )
}
