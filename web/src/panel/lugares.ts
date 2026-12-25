/** A dónde puede ir cada rol: navegación y acciones del buscador. Puro: lo usan el panel y su demostración. */
import { puede, type Accion as Hacer, type Recurso, type Rol } from '../payload/permisos'
import type { Accion } from './cliente/Abre'
import type { Lugar } from './cliente/Navega'

export function lugares(rol: Rol, cuenta: number): { principales: Lugar[]; otros: Lugar[]; acciones: Accion[] } {
  const si = <T,>(r: Recurso, a: Hacer, x: T): T[] => (puede(rol, r, a) ? [x] : [])
  const principales: Lugar[] = [
    { a: '/panel', texto: 'Hoy', icono: 'hoy' },
    { a: '/panel/pedidos', texto: 'Pedidos', icono: 'pedidos', cuenta },
    { a: '/panel/productos', texto: 'Productos', icono: 'productos' },
  ]
  const otros: Lugar[] = [
    { a: '/panel/fotos', texto: 'Fotos', icono: 'fotos' },
    ...si<Lugar>('clientes', 'leer', { a: '/panel/clientes', texto: 'Clientes', icono: 'clientes' }),
    ...si<Lugar>('cupones', 'leer', { a: '/panel/cupones', texto: 'Cupones', icono: 'cupones' }),
    ...si<Lugar>('envio', 'editar', { a: '/panel/envios', texto: 'Envíos', icono: 'envios' }),
    ...si<Lugar>('personal', 'leer', { a: '/panel/equipo', texto: 'Equipo', icono: 'equipo' }),
    ...si<Lugar>('bitacora', 'leer', { a: '/panel/bitacora', texto: 'Bitácora', icono: 'bitacora' }),
  ]
  const acciones: Accion[] = [
    { a: '/panel/pedidos?ver=preparar', texto: 'Pedidos por preparar', icono: 'pedidos', dice: 'pendientes surtir empacar' },
    { a: '/panel/pedidos?ver=enviar', texto: 'Pedidos por enviar', icono: 'envios', dice: 'guia paqueteria' },
    ...si<Accion>('productos', 'crear', { a: '/panel/productos/nuevo', texto: 'Agregar un producto', icono: 'agrega', dice: 'nuevo crear' }),
    { a: '/panel/productos?ver=poco', texto: 'Productos que se están acabando', icono: 'productos', dice: 'existencias stock inventario agotado' },
    { a: '/panel/productos?ver=incompletos', texto: 'Fichas incompletas', icono: 'productos', dice: 'falta ingredientes presentacion' },
    ...si<Accion>('pedidos', 'exportar', { a: '/api/tienda/admin/exportar?tipo=pedidos', texto: 'Descargar los pedidos en Excel', icono: 'bitacora', dice: 'exportar reporte' }),
    ...[...principales, ...otros].map((l) => ({ a: l.a, texto: l.texto, icono: l.icono })),
  ]
  return { principales, otros, acciones }
}
