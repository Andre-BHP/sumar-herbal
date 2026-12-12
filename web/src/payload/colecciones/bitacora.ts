import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionConfig,
  GlobalAfterChangeHook,
  PayloadRequest,
} from 'payload'
import { nadie, permiso } from '../acceso'
import { esPersonal } from '../permisos'

export const ACCIONES = [
  'crear',
  'editar',
  'borrar',
  'cambiar_estado',
  'iniciar_sesion',
  'exportar',
] as const
export type AccionBitacora = (typeof ACCIONES)[number]

const ETIQUETAS: Record<AccionBitacora, string> = {
  crear: 'Creó',
  editar: 'Editó',
  borrar: 'Borró',
  cambiar_estado: 'Cambió el estado',
  iniciar_sesion: 'Inició sesión',
  exportar: 'Exportó',
}

/** Bitácora de acciones del personal. Nadie la edita ni la borra desde el panel. */
export const Bitacora: CollectionConfig = {
  slug: 'bitacora',
  labels: { singular: 'Movimiento', plural: 'Bitácora' },
  admin: {
    useAsTitle: 'resumen',
    defaultColumns: ['createdAt', 'nombreUsuario', 'accion', 'coleccion', 'resumen'],
    group: 'Sistema',
    description: 'Quién hizo qué y cuándo. Solo lectura.',
  },
  defaultSort: '-createdAt',
  access: { read: permiso('bitacora', 'leer'), create: nadie, update: nadie, delete: nadie },
  fields: [
    { name: 'usuario', type: 'relationship', relationTo: 'usuarios', index: true },
    { name: 'nombreUsuario', label: 'Persona', type: 'text' },
    { name: 'rol', type: 'text' },
    {
      name: 'accion',
      label: 'Acción',
      type: 'select',
      required: true,
      index: true,
      options: ACCIONES.map((a) => ({ label: ETIQUETAS[a], value: a })),
    },
    { name: 'coleccion', label: 'Sección', type: 'text', index: true },
    { name: 'documento', label: 'Registro', type: 'text' },
    { name: 'resumen', type: 'text' },
    { name: 'cambios', type: 'json', admin: { description: 'Campo: [antes, después]' } },
    { name: 'ip', label: 'IP', type: 'text' },
  ],
}

type Doc = Record<string, unknown>

const IGNORAR = new Set([
  'updatedAt',
  'createdAt',
  'historial',
  'hash',
  'salt',
  'password',
  'resetPasswordToken',
  'resetPasswordExpiration',
  'loginAttempts',
  'lockUntil',
  'sessions',
  'stockLiberado',
])

/** Documentos relacionados (poblados o no) se comparan por id, también dentro de arreglos. */
function norm(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(norm)
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    const o = v as Doc
    if ('id' in o && 'createdAt' in o) return o.id
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, norm(x)]))
  }
  return v
}

/** Campos que cambiaron, sin contraseñas ni metadatos. */
export function diferencias(
  antes: Doc | undefined,
  despues: Doc,
): Record<string, [unknown, unknown]> {
  const cambios: Record<string, [unknown, unknown]> = {}
  for (const k of Object.keys(despues)) {
    if (IGNORAR.has(k) || k.endsWith('Texto')) continue
    const a = antes?.[k]
    const d = despues[k]
    if (JSON.stringify(norm(a)) !== JSON.stringify(norm(d)))
      cambios[k] = [norm(a) ?? null, norm(d) ?? null]
  }
  return cambios
}

// Misma regla que servicios/limite.ts: la primera entrada de X-Forwarded-For la escribe el cliente.
const ip = (req: Partial<PayloadRequest>) =>
  req.headers?.get?.('x-real-ip')?.trim() ||
  (req.headers?.get?.('x-forwarded-for') ?? '').split(',').at(-1)?.trim() ||
  null

export async function registrar(
  req: PayloadRequest,
  d: {
    accion: AccionBitacora
    coleccion: string
    documento?: string | number | null
    resumen: string
    cambios?: unknown
  },
): Promise<void> {
  const u = req.user as { id?: number; nombre?: string; email?: string; rol?: string } | null
  if (!u || !esPersonal(u.rol)) return
  // Sin try/catch a propósito: va en la misma transacción que el cambio. Si se tragara el error,
  // PostgreSQL abortaría la transacción y el cambio se perdería en silencio.
  await req.payload.create({
    collection: 'bitacora',
    data: {
      usuario: u.id,
      nombreUsuario: u.nombre || u.email,
      rol: u.rol,
      accion: d.accion,
      coleccion: d.coleccion,
      documento: d.documento == null ? null : String(d.documento),
      resumen: d.resumen.slice(0, 300),
      cambios: d.cambios ?? null,
      ip: ip(req),
    } as never,
    req,
    overrideAccess: true,
    context: { interno: true },
  })
}

/** Hooks listos para cualquier colección: crear, editar y borrar del personal. */
export function conBitacora(
  coleccion: string,
  titulo: (d: Doc) => string,
): { afterChange: CollectionAfterChangeHook[]; afterDelete: CollectionAfterDeleteHook[] } {
  return {
    afterChange: [
      async ({ doc, previousDoc, operation, req, context }) => {
        if (context?.interno || context?.sinBitacora) return doc
        const cambios = operation === 'update' ? diferencias(previousDoc, doc) : null
        if (operation === 'update' && !Object.keys(cambios!).length) return doc
        const accion: AccionBitacora =
          operation === 'create'
            ? 'crear'
            : cambios && 'estado' in cambios
              ? 'cambiar_estado'
              : 'editar'
        const resumen =
          accion === 'cambiar_estado'
            ? `${titulo(doc)}: ${cambios!.estado[0]} → ${cambios!.estado[1]}`
            : `${ETIQUETAS[accion]} ${titulo(doc)}`
        await registrar(req, { accion, coleccion, documento: doc.id as number, resumen, cambios })
        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        await registrar(req, {
          accion: 'borrar',
          coleccion,
          documento: doc.id as number,
          resumen: `Borró ${titulo(doc)}`,
        })
        return doc
      },
    ],
  }
}

export const bitacoraGlobal =
  (nombre: string): GlobalAfterChangeHook =>
  async ({ doc, previousDoc, req }) => {
    const cambios = diferencias(previousDoc, doc)
    if (Object.keys(cambios).length)
      await registrar(req, {
        accion: 'editar',
        coleccion: nombre,
        resumen: `Editó ${nombre}`,
        cambios,
      })
    return doc
  }
