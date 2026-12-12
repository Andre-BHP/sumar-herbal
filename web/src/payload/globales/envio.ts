import type { GlobalConfig } from 'payload'
import { soloAdmin, todos } from '../acceso'
import { revalidarCatalogo } from '../revalidar'

export const Envio: GlobalConfig = {
  slug: 'envio',
  label: 'Envío',
  admin: { group: 'Tienda', description: 'El total de cada pedido se calcula con estos valores.' },
  access: { read: todos, update: soloAdmin },
  hooks: { afterChange: [() => revalidarCatalogo()] },
  fields: [
    { name: 'costo', label: 'Costo fijo (MXN)', type: 'number', required: true, min: 0, defaultValue: 120 },
    {
      name: 'gratisDesde',
      label: 'Envío gratis desde (MXN)',
      type: 'number',
      min: 0,
      admin: { description: 'Déjalo vacío si no hay envío gratis.' },
    },
    { name: 'paqueteria', label: 'Paquetería habitual', type: 'text' },
  ],
}
