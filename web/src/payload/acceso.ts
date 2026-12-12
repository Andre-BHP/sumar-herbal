import type { Access, FieldAccess } from 'payload'
import { esPersonal, puede, type Accion, type Recurso } from './permisos'

type ConRol = { rol?: string | null; id?: number | string } | null | undefined

export const esAdmin = (u: ConRol): boolean => u?.rol === 'admin'
export const esDelPersonal = (u: ConRol): boolean => esPersonal(u?.rol)

/** Acceso de colección según la matriz de permisos. */
export const permiso =
  (recurso: Recurso, accion: Accion): Access =>
  ({ req }) =>
    puede((req.user as ConRol)?.rol, recurso, accion)

export const soloAdmin: Access = ({ req }) => esAdmin(req.user as ConRol)
export const soloAdminCampo: FieldAccess = ({ req }) => esAdmin(req.user as ConRol)
export const nadie: Access = () => false
export const todos: Access = () => true

/** Personal autorizado ve todo; el usuario solo su propio registro. */
export const adminOSiMismo: Access = ({ req }) => {
  const u = req.user as ConRol
  if (!u) return false
  if (esAdmin(u)) return true
  return { id: { equals: u.id } }
}
