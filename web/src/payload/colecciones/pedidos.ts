import type { CollectionConfig, Field } from 'payload'
import { APIError } from 'payload'
import { nadie, permiso } from '../acceso'
import { ESTADOS, type EstadoOrden } from '../../comercio/tipos'
import { devuelveExistencias, validarCambioManual } from '../../comercio/reglas'
import { ErrorDominio } from '../../comercio/errores'
import { devolverCuponSQL, devolverStockSQL, docAOrden } from '../../servicios/almacen-payload'
import { notificador } from '../../servicios/notificador'
import { ETIQUETA_ROL, puedeCambiarEstado, type Rol } from '../permisos'
import { conBitacora } from './bitacora'

const pesos = (c?: number | null) =>
  c == null ? '' : new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(c / 100)

const soloLectura = { readOnly: true }

const dinero = (name: string, label: string, requerido = true): Field[] => [
  { name, type: 'number', required: requerido, defaultValue: requerido ? undefined : 0, admin: { hidden: true } },
  {
    name: `${name}Texto`,
    label,
    type: 'text',
    virtual: true,
    admin: soloLectura,
    hooks: { afterRead: [({ siblingData }) => pesos(siblingData?.[name])] },
  },
]

export const ETIQUETAS_ESTADO: Record<EstadoOrden, string> = {
  pendiente: 'Pendiente de pago',
  pagado: 'Pagado, por preparar',
  preparando: 'Preparando',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
}

const bitacora = conBitacora('pedidos', (d) => `pedido ${d.folio}`)

export const Pedidos: CollectionConfig = {
  slug: 'pedidos',
  labels: { singular: 'Pedido', plural: 'Pedidos' },
  admin: {
    useAsTitle: 'folio',
    defaultColumns: ['folio', 'estado', 'clienteNombre', 'totalCentavosTexto', 'createdAt'],
    group: 'Ventas',
    description:
      'Para enviar: escribe paquetería y guía, y cambia el estado a Enviado. Al cliente le llega un correo en cada cambio. El pago lo confirma PayPal o Stripe.',
    listSearchableFields: ['folio', 'cliente.email', 'cliente.nombre'],
  },
  defaultSort: '-createdAt',
  access: { read: permiso('pedidos', 'leer'), update: permiso('pedidos', 'editar'), create: nadie, delete: nadie },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, operation, context, req }) => {
        if (operation !== 'update' || context?.interno) return data
        const de = originalDoc?.estado as EstadoOrden
        const a = (data.estado ?? de) as EstadoOrden
        if (de === a) return data
        const u = req.user as { nombre?: string; email?: string; rol?: Rol } | null
        try {
          if (!puedeCambiarEstado(u?.rol, a)) {
            throw new ErrorDominio(`El rol ${ETIQUETA_ROL[u?.rol ?? 'cliente']} no puede marcar pedidos como ${ETIQUETAS_ESTADO[a].toLowerCase()}`)
          }
          validarCambioManual(de, a, data.paqueteria ?? originalDoc?.paqueteria, data.guia ?? originalDoc?.guia)
        } catch (e) {
          throw new APIError((e as Error).message, 400, undefined, true)
        }
        const ahora = new Date().toISOString()
        if (a === 'enviado') data.enviadoEn = ahora
        if (a === 'entregado') data.entregadoEn = ahora
        const nota = (data.notaCambio as string | undefined)?.trim() || null
        data.historial = [
          ...((originalDoc?.historial as unknown[]) ?? []),
          { de, a, por: `${u?.nombre || u?.email} (${ETIQUETA_ROL[u?.rol ?? 'cliente']})`, fecha: ahora, nota },
        ]
        data.notaCambio = null
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, context, req }) => {
        if (operation !== 'update' || context?.interno) return doc
        const de = previousDoc?.estado as EstadoOrden
        const a = doc.estado as EstadoOrden
        if (de === a) return doc
        if (devuelveExistencias(de, a) && !doc.stockLiberado) {
          for (const i of doc.items ?? []) {
            const pid = typeof i.producto === 'object' ? i.producto.id : i.producto
            await devolverStockSQL(req.payload, req, pid, i.cantidad)
          }
          await req.payload.update({ collection: 'pedidos', id: doc.id, data: { stockLiberado: true }, req, context: { interno: true } })
        }
        if (a === 'cancelado' && doc.cupon) await devolverCuponSQL(req.payload, req, typeof doc.cupon === 'object' ? doc.cupon.id : doc.cupon)
        await notificador().estadoCambiado(docAOrden(doc))
        return doc
      },
      ...bitacora.afterChange,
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
          options: ESTADOS.map((e) => ({ label: ETIQUETAS_ESTADO[e], value: e })),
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
      name: 'notaCambio',
      label: 'Nota del cambio de estado',
      type: 'text',
      maxLength: 200,
      virtual: true,
      admin: { description: 'Opcional. Queda en el historial; por ejemplo, el número de reembolso de PayPal.' },
    },
    {
      name: 'comprobante',
      type: 'ui',
      admin: { components: { Field: '/payload/admin/BotonesPedido#BotonesPedido' } },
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
      name: 'clienteNombre',
      label: 'Cliente',
      type: 'text',
      virtual: true,
      admin: { hidden: true },
      hooks: { afterRead: [({ siblingData }) => siblingData?.cliente?.nombre ?? ''] },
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
    ...dinero('descuentoCentavos', 'Descuento', false),
    ...dinero('envioCentavos', 'Envío'),
    ...dinero('totalCentavos', 'Total'),
    {
      type: 'row',
      fields: [
        { name: 'cupon', label: 'Cupón', type: 'relationship', relationTo: 'cupones', admin: soloLectura },
        { name: 'cuponCodigo', label: 'Código del cupón', type: 'text', admin: soloLectura },
      ],
    },
    { name: 'notas', label: 'Notas del cliente', type: 'textarea', admin: soloLectura },
    {
      name: 'historial',
      label: 'Historial de estados',
      type: 'array',
      admin: { readOnly: true, initCollapsed: false },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'de', type: 'select', options: ESTADOS.map((e) => ({ label: ETIQUETAS_ESTADO[e], value: e })) },
            { name: 'a', type: 'select', required: true, options: ESTADOS.map((e) => ({ label: ETIQUETAS_ESTADO[e], value: e })) },
            { name: 'fecha', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
          ],
        },
        { type: 'row', fields: [{ name: 'por', type: 'text', required: true }, { name: 'nota', type: 'text' }] },
      ],
    },
    { name: 'usuario', type: 'relationship', relationTo: 'usuarios', admin: { position: 'sidebar', readOnly: true } },
    { name: 'apartadoHasta', label: 'Apartado hasta', type: 'date', index: true, admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'stockLiberado', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
    { name: 'pagadoEn', label: 'Pagado el', type: 'date', index: true, admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'enviadoEn', label: 'Enviado el', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'entregadoEn', label: 'Entregado el', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
