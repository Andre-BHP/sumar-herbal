import type { CollectionConfig } from 'payload'
import { permiso, todos } from '../acceso'

/** Fotos. Payload genera los tamaños con sharp; en producción se guardan en Cloudflare R2. */
export const Medios: CollectionConfig = {
  slug: 'medios',
  labels: { singular: 'Foto', plural: 'Fotos' },
  admin: { group: 'Catálogo', description: 'Sube la foto del producto con fondo blanco o transparente. Se recorta y optimiza sola.' },
  access: { read: todos, create: permiso('productos', 'crear'), update: permiso('productos', 'editar'), delete: permiso('productos', 'borrar') },
  fields: [{ name: 'alt', label: 'Texto alternativo', type: 'text', required: true }],
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
    formatOptions: { format: 'webp', options: { quality: 82 } },
    resizeOptions: { width: 1200, height: 1500, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, withoutEnlargement: false },
    imageSizes: [
      { name: 'chica', width: 360, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'media', width: 720, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'grande', width: 1080, formatOptions: { format: 'webp', options: { quality: 80 } } },
    ],
    adminThumbnail: 'chica',
    focalPoint: false,
  },
}
