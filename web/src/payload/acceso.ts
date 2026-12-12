import type { Access, FieldAccess } from 'payload'

type ConRol = { rol?: string | null; id?: number | string } | null | undefined

export const esAdmin = (u: ConRol): boolean => u?.rol === 'admin'

export const soloAdmin: Access = ({ req }) => esAdmin(req.user as ConRol)
export const soloAdminCampo: FieldAccess = ({ req }) => esAdmin(req.user as ConRol)
export const nadie: Access = () => false
export const todos: Access = () => true

/** Admin ve todo; el usuario solo su propio registro. */
export const adminOSiMismo: Access = ({ req }) => {
  const u = req.user as ConRol
  if (!u) return false
  if (esAdmin(u)) return true
  return { id: { equals: u.id } }
}
