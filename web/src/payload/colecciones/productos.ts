import type { CollectionConfig } from 'payload'
import { esAdmin, soloAdmin } from '../acceso'
import { LINEAS } from '../../comercio/tipos'
import { revalidarCatalogo } from '../revalidar'

const slugificar = (t: string) =>
  t
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export const Productos: CollectionConfig = {
  slug: 'productos',
  labels: { singular: 'Producto', plural: 'Productos' },
  admin: {
    useAsTitle: 'nombre',
    defaultColumns: ['nombre', 'linea', 'precio', 'stock', 'activo'],
    group: 'Catálogo',
    description: 'Textos como apoyo al bienestar, sin prometer curar.',
  },
  defaultSort: 'posicion',
  access: {
    // El público solo ve productos activos.
    read: ({ req }) => (esAdmin(req.user as never) ? true : { activo: { equals: true } }),
    create: soloAdmin,
    update: soloAdmin,
    delete: soloAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.nombre) data.slug = slugificar(data.nombre)
        return data
      },
    ],
    afterChange: [({ doc }) => revalidarCatalogo(doc.slug)],
    afterDelete: [({ doc }) => revalidarCatalogo(doc.slug)],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'nombre', type: 'text', required: true, maxLength: 160 },
        { name: 'linea', label: 'Línea', type: 'select', required: true, options: LINEAS.map((l) => ({ label: l, value: l })) },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'precio', label: 'Precio (MXN, IVA incluido)', type: 'number', required: true, min: 1, max: 100000, admin: { step: 1 } },
        { name: 'stock', label: 'Existencias', type: 'number', required: true, min: 0, defaultValue: 0, admin: { step: 1 } },
      ],
    },
    { name: 'foto', type: 'upload', relationTo: 'medios' },
    { name: 'descripcion', label: 'Descripción', type: 'textarea', maxLength: 2000 },
    {
      type: 'row',
      fields: [
        { name: 'presentacion', label: 'Presentación', type: 'text', maxLength: 120, admin: { placeholder: 'Gotero 30 ml' } },
        { name: 'objetivo', label: 'Objetivo de bienestar', type: 'text', maxLength: 80, admin: { placeholder: 'Descanso y calma' } },
      ],
    },
    { name: 'modoUso', label: 'Modo de uso', type: 'textarea', maxLength: 1000 },
    { name: 'ingredientes', type: 'textarea', maxLength: 2000 },
    {
      name: 'ventaEnLinea',
      label: 'Se paga en línea',
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar', description: 'Si se quita, el producto se pide por WhatsApp (ADR 0001, CBD).' },
    },
    { name: 'activo', label: 'Visible en la tienda', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    { name: 'destacado', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    { name: 'posicion', label: 'Orden', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'slug', type: 'text', unique: true, index: true, admin: { position: 'sidebar', description: 'Dirección de la ficha. Se llena sola.' } },
  ],
}
