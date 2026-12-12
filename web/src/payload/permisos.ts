/**
 * Roles y permisos del personal. Matriz en código (no en tablas) para que se pruebe y no se
 * pueda romper desde el panel. La documentación para André está en DESPLIEGUE.md, sección Roles.
 */
import type { EstadoOrden } from '../comercio/tipos'

export const ROLES = ['admin', 'ventas', 'almacen', 'cliente'] as const
export type Rol = (typeof ROLES)[number]
export const PERSONAL: Rol[] = ['admin', 'ventas', 'almacen']

export const ETIQUETA_ROL: Record<Rol, string> = {
  admin: 'Administración',
  ventas: 'Ventas',
  almacen: 'Almacén',
  cliente: 'Cliente',
}

export type Recurso = 'productos' | 'pedidos' | 'pagos' | 'cupones' | 'envio' | 'clientes' | 'personal' | 'bitacora' | 'tablero'
export type Accion = 'leer' | 'crear' | 'editar' | 'borrar' | 'exportar'

const todos = PERSONAL
const MATRIZ: Record<Recurso, Partial<Record<Accion, Rol[]>>> = {
  productos: { leer: todos, crear: ['admin', 'almacen'], editar: ['admin', 'almacen'], borrar: ['admin'], exportar: todos },
  pedidos: { leer: todos, editar: todos, exportar: ['admin', 'ventas'] },
  pagos: { leer: ['admin', 'ventas'] },
  cupones: { leer: ['admin', 'ventas'], crear: ['admin', 'ventas'], editar: ['admin', 'ventas'], borrar: ['admin'] },
  envio: { leer: todos, editar: ['admin'] },
  clientes: { leer: ['admin', 'ventas'], exportar: ['admin'] },
  personal: { leer: ['admin'], crear: ['admin'], editar: ['admin'], borrar: ['admin'] },
  bitacora: { leer: ['admin'] },
  tablero: { leer: todos },
}

export const esRol = (r: unknown): r is Rol => typeof r === 'string' && (ROLES as readonly string[]).includes(r)
export const esPersonal = (r: unknown): boolean => esRol(r) && PERSONAL.includes(r)

export function puede(rol: unknown, recurso: Recurso, accion: Accion): boolean {
  return esRol(rol) && (MATRIZ[recurso][accion] ?? []).includes(rol)
}

/** Almacén prepara, envía y marca entregado; ventas y administración también cancelan y reembolsan. */
const ESTADOS_ALMACEN: EstadoOrden[] = ['preparando', 'enviado', 'entregado']

export function puedeCambiarEstado(rol: unknown, a: EstadoOrden): boolean {
  if (rol === 'admin' || rol === 'ventas') return true
  if (rol === 'almacen') return ESTADOS_ALMACEN.includes(a)
  return false
}

/** Tabla legible de la matriz, para la documentación y el panel. */
export function tablaPermisos(): { recurso: Recurso; accion: Accion; roles: Rol[] }[] {
  return (Object.keys(MATRIZ) as Recurso[]).flatMap((recurso) =>
    (Object.keys(MATRIZ[recurso]) as Accion[]).map((accion) => ({ recurso, accion, roles: MATRIZ[recurso][accion]! })),
  )
}
