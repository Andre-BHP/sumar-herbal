import type { CollectionConfig } from 'payload'
import { nadie, permiso, soloAdmin } from '../acceso'

/** Bitácora de pagos por proveedor. Solo lectura para la administración. */
export const Pagos: CollectionConfig = {
  slug: 'pagos',
  labels: { singular: 'Pago', plural: 'Pagos' },
  admin: { useAsTitle: 'referencia', defaultColumns: ['referencia', 'proveedor', 'estado', 'montoCentavos', 'createdAt'], group: 'Ventas' },
  access: { read: permiso('pagos', 'leer'), create: nadie, update: nadie, delete: nadie },
  fields: [
    { name: 'pedido', type: 'relationship', relationTo: 'pedidos', required: true, index: true },
    { name: 'proveedor', type: 'select', required: true, options: ['paypal', 'stripe'] },
    { name: 'referencia', type: 'text', required: true },
    { name: 'clave', type: 'text', required: true, unique: true, index: true, admin: { hidden: true } },
    { name: 'montoCentavos', label: 'Monto (centavos)', type: 'number', required: true },
    { name: 'moneda', type: 'text', required: true, defaultValue: 'MXN' },
    {
      name: 'estado',
      type: 'select',
      required: true,
      options: ['creado', 'capturado', 'fallido', 'reembolsado', 'monto_incorrecto', 'capturado_sin_stock'],
    },
    { name: 'capturaId', type: 'text' },
    { name: 'detalle', type: 'text' },
  ],
}

export const EventosWebhook: CollectionConfig = {
  slug: 'eventos-webhook',
  labels: { singular: 'Evento de pago', plural: 'Eventos de pago' },
  admin: { useAsTitle: 'clave', group: 'Sistema', hidden: ({ user }) => (user as { rol?: string })?.rol !== 'admin' },
  access: { read: soloAdmin, create: nadie, update: nadie, delete: nadie },
  fields: [
    { name: 'clave', type: 'text', required: true, unique: true, index: true },
    { name: 'tipo', type: 'text', required: true },
  ],
}
