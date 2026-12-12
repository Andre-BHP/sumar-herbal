import { APIError, type CollectionConfig } from 'payload'
import { permiso } from '../acceso'
import { TIPOS_CUPON } from '../../comercio/tipos'
import { conBitacora } from './bitacora'

const ETIQUETAS = { porcentaje: 'Porcentaje', monto: 'Monto fijo (MXN)', envio_gratis: 'Envío gratis' }
const bitacora = conBitacora('cupones', (d) => `cupón ${d.codigo}`)

export const Cupones: CollectionConfig = {
  slug: 'cupones',
  labels: { singular: 'Cupón', plural: 'Cupones' },
  admin: {
    useAsTitle: 'codigo',
    defaultColumns: ['codigo', 'tipo', 'valor', 'usos', 'usosMaximos', 'hasta', 'activo'],
    group: 'Ventas',
    description: 'El descuento se calcula en el servidor. El total nunca queda en cero.',
  },
  access: {
    read: permiso('cupones', 'leer'),
    create: permiso('cupones', 'crear'),
    update: permiso('cupones', 'editar'),
    delete: permiso('cupones', 'borrar'),
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data) return data
        if (data.codigo) data.codigo = String(data.codigo).trim().toUpperCase().replace(/\s+/g, '')
        if (data.tipo === 'porcentaje' && (data.valor < 1 || data.valor > 100)) {
          throw new APIError('El porcentaje va de 1 a 100', 400, undefined, true)
        }
        if (data.desde && data.hasta && new Date(data.hasta) < new Date(data.desde)) {
          throw new APIError('La fecha final es anterior a la inicial', 400, undefined, true)
        }
        return data
      },
    ],
    ...bitacora,
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'codigo', label: 'Código', type: 'text', required: true, unique: true, index: true, maxLength: 30, admin: { description: 'Se guarda en mayúsculas, sin espacios.' } },
        { name: 'tipo', type: 'select', required: true, defaultValue: 'porcentaje', options: TIPOS_CUPON.map((t) => ({ label: ETIQUETAS[t], value: t })) },
        {
          name: 'valor',
          type: 'number',
          required: true,
          min: 0,
          defaultValue: 10,
          admin: { description: 'Porcentaje: de 1 a 100. Monto: pesos. Envío gratis: no se usa.' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'minimo', label: 'Compra mínima (MXN)', type: 'number', min: 0, defaultValue: 0 },
        { name: 'usosMaximos', label: 'Usos máximos', type: 'number', min: 1, admin: { description: 'Vacío: sin límite.' } },
        { name: 'usosPorCliente', label: 'Usos por cliente', type: 'number', min: 1, admin: { description: 'Por correo. Vacío: sin límite.' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'desde', label: 'Vigente desde', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'hasta', label: 'Vigente hasta', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
    { name: 'usos', label: 'Usos hasta hoy', type: 'number', defaultValue: 0, admin: { readOnly: true, position: 'sidebar' } },
    { name: 'activo', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    { name: 'nota', label: 'Nota interna', type: 'text', maxLength: 200 },
  ],
}
