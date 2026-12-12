import type { CollectionConfig, Field } from 'payload'
import { APIError } from 'payload'
import { nadie, soloAdmin } from '../acceso'
import { ESTADOS, type EstadoOrden } from '../../comercio/tipos'
import { validarTransicion } from '../../comercio/reglas'
import { ErrorDominio } from '../../comercio/errores'
import { devolverStockSQL, docAOrden } from '../../servicios/almacen-payload'
import { notificador } from '../../servicios/notificador'

const pesos = (c?: number | null) =>
  c == null ? '' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(c / 100)

const soloLectura = { readOnly: true }

const dinero = (name: string, label: string): Field[] => [
  { name, type: 'number', required: true, admin: { hidden: true } },
  {
    name: `${name}Texto`,
    label,
    type: 'text',
    virtual: true,
    admin: soloLectura,
    hooks: { afterRead: [({ siblingData }) => pesos(siblingData?.[name])] },
  },
]

const ETIQUETAS: Record<EstadoOrden, string> = {
  pendiente: 'Pendiente de pago',
  pagada: 'Pagado (por enviar)',
  enviada: 'Enviado',
  entregada: 'Entregado',
  cancelada: 'Cancelado',
}

export const Pedidos: CollectionConfig = {
  slug: 'pedidos',
  labels: { singular: 'Pedido', plural: 'Pedidos' },
  admin: {
    useAsTitle: 'folio',
    defaultColumns: ['folio', 'estado', 'totalCentavosTexto', 'createdAt'],
    group: 'Tienda',
    description: 'Para enviar: cambia el estado a Enviado y escribe paquetería y guía. Al cliente le llega un correo.',
  },
  defaultSort: '-createdAt',
  access: { read: soloAdmin, update: soloAdmin, create: nadie, delete: nadie },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, operation, context }) => {
        if (operation !== 'update' || context?.interno) return data
        const de = originalDoc?.estado as EstadoOrden
        const a = (data.estado ?? de) as EstadoOrden
        try {
          if (de !== a && a === 'pagada') throw new ErrorDominio('El pago lo confirma PayPal o Stripe; no se marca a mano')
          validarTransicion(de, a)
          if (a === 'enviada' && de !== 'enviada') {
            if (!data.paqueteria?.trim() || !data.guia?.trim()) {
              throw new ErrorDominio('Para marcar como enviado escribe la paquetería y el número de guía')
            }
            data.enviadoEn = new Date().toISOString()
          }
        } catch (e) {
          throw new APIError((e as Error).message, 400, undefined, true)
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, context, req }) => {
        if (operation !== 'update' || context?.interno) return doc
        if (previousDoc?.estado !== 'cancelada' && doc.estado === 'cancelada' && !doc.stockLiberado) {
          for (const i of doc.items ?? []) {
            const pid = typeof i.producto === 'object' ? i.producto.id : i.producto
            await devolverStockSQL(req.payload, req, pid, i.cantidad)
          }
          await req.payload.update({ collection: 'pedidos', id: doc.id, data: { stockLiberado: true }, req, context: { interno: true } })
        }
        if (previousDoc?.estado !== 'enviada' && doc.estado === 'enviada') {
          await notificador().pedidoEnviado(docAOrden(doc))
        }
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'folio', type: 'text', required: true, unique: true, index: true, admin: soloLectura },
        {
          name: 'estado',
          type: 'select',
          required: true,
          defaultValue: 'pendiente',
          index: true,
          options: ESTADOS.map((e) => ({ label: ETIQUETAS[e], value: e })),
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'paqueteria', label: 'Paquetería', type: 'text', maxLength: 60 },
        { name: 'guia', label: 'Número de guía', type: 'text', maxLength: 80 },
      ],
    },
    {
      name: 'cliente',
      type: 'group',
      admin: soloLectura,
      fields: [
        { name: 'nombre', type: 'text', required: true },
        { name: 'email', label: 'Correo', type: 'email', required: true, index: true },
        { name: 'telefono', label: 'Teléfono', type: 'text', required: true },
      ],
    },
    {
      name: 'envio',
      label: 'Envío',
      type: 'group',
      admin: soloLectura,
      fields: [
        { name: 'calle', type: 'text', required: true },
        { name: 'colonia', type: 'text', required: true },
        { name: 'ciudad', type: 'text', required: true },
        { name: 'estado', type: 'text', required: true },
        { name: 'cp', label: 'Código postal', type: 'text', required: true },
        { name: 'referencias', type: 'text' },
      ],
    },
    {
      name: 'items',
      label: 'Productos',
      type: 'array',
      admin: soloLectura,
      fields: [
        { name: 'producto', type: 'relationship', relationTo: 'productos', required: true },
        { name: 'nombre', type: 'text', required: true },
        { name: 'precioUnitarioCentavos', type: 'number', required: true, admin: { hidden: true } },
        { name: 'cantidad', type: 'number', required: true },
      ],
    },
    ...dinero('subtotalCentavos', 'Subtotal'),
    ...dinero('envioCentavos', 'Envío'),
    ...dinero('totalCentavos', 'Total'),
    { name: 'notas', type: 'textarea', admin: soloLectura },
    { name: 'usuario', type: 'relationship', relationTo: 'usuarios', admin: { position: 'sidebar', readOnly: true } },
    { name: 'apartadoHasta', label: 'Apartado hasta', type: 'date', index: true, admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'stockLiberado', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
    { name: 'pagadoEn', label: 'Pagado el', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'enviadoEn', label: 'Enviado el', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
