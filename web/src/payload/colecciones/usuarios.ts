import { APIError, type CollectionConfig } from 'payload'
import { adminOSiMismo, esAdmin, soloAdmin, soloAdminCampo, todos } from '../acceso'

export const Usuarios: CollectionConfig = {
  slug: 'usuarios',
  labels: { singular: 'Usuario', plural: 'Usuarios' },
  admin: { useAsTitle: 'email', defaultColumns: ['nombre', 'email', 'rol'], group: 'Tienda' },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    // Límite de intentos de inicio de sesión (antes era el limitador de S1).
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
  },
  access: {
    admin: ({ req }) => esAdmin(req.user as never),
    create: todos,
    read: adminOSiMismo,
    update: adminOSiMismo,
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
      options: [
        { label: 'Administración', value: 'admin' },
        { label: 'Cliente', value: 'cliente' },
      ],
      // Solo la administración puede dar o quitar el rol; al registrarse siempre es cliente.
      access: { create: soloAdminCampo, update: soloAdminCampo },
      saveToJWT: true,
    },
  ],
}
