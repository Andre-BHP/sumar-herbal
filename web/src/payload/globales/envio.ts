import type { GlobalConfig } from 'payload'
import { ESTADOS_MX } from '../../comercio/tipos'
import { permiso, todos } from '../acceso'
import { revalidarCatalogo } from '../revalidar'
import { bitacoraGlobal } from '../colecciones/bitacora'

export { ESTADOS_MX }

export const Envio: GlobalConfig = {
  slug: 'envio',
  label: 'Envío',
  admin: {
    group: 'Ventas',
    description: 'El total de cada pedido se calcula con estos valores. Un estado sin zona paga la tarifa general.',
  },
  access: { read: todos, update: permiso('envio', 'editar') },
  hooks: { afterChange: [() => revalidarCatalogo(), bitacoraGlobal('envío')] },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'costo', label: 'Tarifa general (MXN)', type: 'number', required: true, min: 0, defaultValue: 120 },
        {
          name: 'gratisDesde',
          label: 'Envío gratis desde (MXN)',
          type: 'number',
          min: 0,
          admin: { description: 'Vacío: sin envío gratis. Ejemplo: 900.' },
        },
      ],
    },
    { name: 'paqueteria', label: 'Paquetería habitual', type: 'text' },
    {
      name: 'zonas',
      label: 'Zonas',
      type: 'array',
      admin: { description: 'Opcional. Por ejemplo, «Zona metropolitana» con Jalisco a $80.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'nombre', type: 'text', required: true, maxLength: 60 },
            { name: 'costo', label: 'Tarifa (MXN)', type: 'number', required: true, min: 0 },
            { name: 'gratisDesde', label: 'Gratis desde (MXN)', type: 'number', min: 0 },
          ],
        },
        { name: 'estados', type: 'select', hasMany: true, required: true, options: ESTADOS_MX.map((e) => ({ label: e, value: e })) },
      ],
    },
  ],
}
