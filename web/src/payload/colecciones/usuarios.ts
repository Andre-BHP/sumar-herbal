import { APIError, type Access, type CollectionConfig, type Where } from 'payload'
import { esAdmin, soloAdmin, soloAdminCampo, todos } from '../acceso'
import { ESTADOS_MX } from '../globales/envio'
import { ETIQUETA_ROL, esPersonal, puede, ROLES } from '../permisos'
import { conBitacora, registrar } from './bitacora'

type ConRol = { rol?: string | null; id?: number | string } | null | undefined

/** Administración ve a todos; ventas ve solo clientes; cada quien se ve a sí mismo. */
const leer: Access = ({ req }) => {
  const u = req.user as ConRol
  if (!u) return false
  if (esAdmin(u)) return true
  if (puede(u.rol, 'clientes', 'leer')) return { or: [{ rol: { equals: 'cliente' } }, { id: { equals: u.id } }] } as Where
  return { id: { equals: u.id } }
}

const propio: Access = ({ req }) => {
  const u = req.user as ConRol
  if (!u) return false
  if (esAdmin(u)) return true
  return { id: { equals: u.id } }
}

const bitacora = conBitacora('usuarios', (d) => `usuario ${d.email}`)

export const Usuarios: CollectionConfig = {
  slug: 'usuarios',
  labels: { singular: 'Usuario', plural: 'Usuarios' },
  admin: { useAsTitle: 'email', defaultColumns: ['nombre', 'email', 'rol', 'createdAt'], group: 'Sistema' },
  auth: {
    // Sesión de 8 horas; el panel y la tienda la renuevan con /api/usuarios/refresh-token mientras se usa.
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' },
  },
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        const p = (data as { password?: string } | undefined)?.password
        if ((operation === 'create' || p) && (!p || p.length < 8)) {
          throw new APIError('La contraseña debe tener al menos 8 caracteres', 400, undefined, true)
        }
        return data
      },
    ],
    afterLogin: [
      async ({ req, user }) => {
        if (esPersonal((user as ConRol)?.rol)) {
          req.user = user as never
          await registrar(req, { accion: 'iniciar_sesion', coleccion: 'usuarios', documento: user.id, resumen: `Inició sesión ${user.email}` })
        }
      },
    ],
    ...bitacora,
  },
  access: {
    admin: ({ req }) => esPersonal((req.user as ConRol)?.rol),
    create: todos,
    read: leer,
    update: propio,
    delete: soloAdmin,
  },
  fields: [
    { name: 'nombre', type: 'text', required: true, maxLength: 120 },
    { name: 'telefono', label: 'Teléfono', type: 'text', maxLength: 20 },
    {
      name: 'rol',
      type: 'select',
      required: true,
      defaultValue: 'cliente',
      options: ROLES.map((r) => ({ label: ETIQUETA_ROL[r], value: r })),
      // Solo la administración da o quita roles; al registrarse siempre es cliente.
      access: { create: soloAdminCampo, update: soloAdminCampo },
      saveToJWT: true,
      admin: { description: 'Ventas: pedidos, cupones y clientes. Almacén: productos, existencias y envíos. Administración: todo.' },
    },
    {
      name: 'direcciones',
      label: 'Direcciones',
      type: 'array',
      maxRows: 5,
      admin: { initCollapsed: true },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'alias', type: 'text', maxLength: 40, admin: { placeholder: 'Casa' } },
            { name: 'predeterminada', type: 'checkbox', defaultValue: false },
          ],
        },
        { name: 'calle', type: 'text', required: true, maxLength: 200 },
        {
          type: 'row',
          fields: [
            { name: 'colonia', type: 'text', required: true, maxLength: 120 },
            { name: 'ciudad', type: 'text', required: true, maxLength: 120 },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'estado', type: 'select', required: true, options: ESTADOS_MX.map((e) => ({ label: e, value: e })) },
            { name: 'cp', label: 'Código postal', type: 'text', required: true, validate: (v: unknown) => (/^\d{5}$/.test(String(v ?? '')) ? true : 'Cinco dígitos') },
          ],
        },
        { name: 'referencias', type: 'text', maxLength: 300 },
      ],
    },
  ],
}
