/** Cupones, envíos, equipo y bitácora: lecturas y cambios. Payload aplica permisos, reglas y bitácora. */
import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { NoEncontrado, ErrorDominio } from '../comercio/errores'
import type { TipoCupon } from '../comercio/tipos'
import { PERSONAL, puede, type Rol } from '../payload/permisos'
import { reqDe, type Personal } from '../servicios/personal'
import { correr, iso, lista, n, POR_PAGINA } from './datos'
import { VENDIDOS } from '../servicios/tablero'
import type { Cupon, Integrante, Movimiento, PaginaBitacora, TarifaEnvio } from './tipos'

const num = (v: unknown) => (v == null ? null : n(v))

export async function cupones(payload: Payload): Promise<Cupon[]> {
  const r = await correr(payload, sql`SELECT c.*, d.descontado FROM cupones c
    LEFT JOIN (SELECT cupon_id, SUM(descuento_centavos) AS descontado FROM pedidos WHERE cupon_id IS NOT NULL AND estado IN (${lista(VENDIDOS)}) GROUP BY 1) d ON d.cupon_id = c.id
    ORDER BY c.activo DESC, c.id DESC LIMIT 200`)
  return r.map((c) => ({
    id: n(c.id), codigo: c.codigo, tipo: c.tipo as TipoCupon, valor: n(c.valor), minimo: n(c.minimo), usosMaximos: num(c.usos_maximos), usosPorCliente: num(c.usos_por_cliente),
    desde: iso(c.desde), hasta: iso(c.hasta), usos: n(c.usos), activo: !!c.activo, nota: c.nota ?? '', descontadoCentavos: n(c.descontado),
  }))
}

export async function guardarCupon(p: Personal, id: number | null, data: Record<string, unknown>): Promise<{ id: number }> {
  const req = await reqDe(p)
  if (typeof data.codigo === 'string') {
    const ya = await p.payload.find({ collection: 'cupones', where: { codigo: { equals: data.codigo } }, limit: 1, depth: 0, overrideAccess: true })
    if (ya.docs[0] && ya.docs[0].id !== id) throw new Repetido(`Ya hay un cupón ${data.codigo}. Usa otro código.`)
  }
  const d = id === null
    ? await p.payload.create({ collection: 'cupones', data: data as never, req, overrideAccess: false, depth: 0 })
    : await p.payload.update({ collection: 'cupones', id, data: data as never, req, overrideAccess: false, depth: 0 })
  return { id: d.id as number }
}

export async function tarifas(payload: Payload): Promise<TarifaEnvio> {
  const e = (await payload.findGlobal({ slug: 'envio', depth: 0, overrideAccess: true })) as Record<string, any>
  return {
    costo: n(e.costo), gratisDesde: num(e.gratisDesde), paqueteria: e.paqueteria ?? '',
    zonas: ((e.zonas ?? []) as Record<string, any>[]).map((z) => ({ nombre: z.nombre, costo: n(z.costo), gratisDesde: num(z.gratisDesde), estados: z.estados ?? [] })),
  }
}
export async function guardarTarifas(p: Personal, t: TarifaEnvio): Promise<{ bien: true }> {
  await p.payload.updateGlobal({ slug: 'envio', data: t as never, req: await reqDe(p), overrideAccess: false, depth: 0 })
  return { bien: true }
}

export async function equipo(payload: Payload): Promise<Integrante[]> {
  const r = await correr(payload, sql`SELECT u.id, u.nombre, u.email, u.rol, u.lock_until, b.ultima FROM usuarios u
    LEFT JOIN (SELECT usuario_id, MAX(created_at) AS ultima FROM bitacora GROUP BY usuario_id) b ON b.usuario_id = u.id
    WHERE u.rol IN (${sql.raw(PERSONAL.map((x) => `'${x}'`).join(','))}) ORDER BY u.rol, u.nombre`)
  return r.map((u) => ({ id: n(u.id), nombre: u.nombre ?? '', email: u.email, rol: u.rol as Rol, ultima: iso(u.ultima), pausada: !!u.lock_until && new Date(u.lock_until) > new Date() }))
}
export async function guardarIntegrante(p: Personal, id: number | null, d: { nombre: string; email?: string; rol: Rol; clave?: string }): Promise<{ id: number }> {
  // Crear una cuenta de cliente es público en la tienda: aquí hace falta decir que esto es del equipo.
  if (!puede(p.user.rol, 'personal', 'editar')) throw new SinPermiso('Tu rol no puede cambiar el equipo')
  const req = await reqDe(p)
  if (id === null) {
    const ya = await p.payload.find({ collection: 'usuarios', where: { email: { equals: d.email!.toLowerCase() } }, limit: 1, depth: 0, overrideAccess: true })
    if (ya.docs.length) throw new Repetido('Ese correo ya tiene cuenta en la tienda. Usa otro.')
    const u = await p.payload.create({ collection: 'usuarios', data: { nombre: d.nombre, email: d.email!, rol: d.rol, password: d.clave! } as never, req, overrideAccess: false, depth: 0 })
    return { id: u.id as number }
  }
  const u = await p.payload.findByID({ collection: 'usuarios', id, depth: 0, overrideAccess: true, disableErrors: true })
  if (!u) throw new NoEncontrado('Esa persona ya no está en el equipo')
  // Nadie se quita a sí mismo la administración: siempre queda quien pueda dar roles.
  if (u.rol === 'admin' && d.rol !== 'admin' && id === p.user.id) throw new Repetido('No puedes quitarte a ti la administración. Pídeselo a otra persona con ese rol.')
  await p.payload.update({ collection: 'usuarios', id, data: { nombre: d.nombre, rol: d.rol } as never, req, overrideAccess: false, depth: 0 })
  return { id }
}
class SinPermiso extends ErrorDominio {
  override readonly codigo = 403
}
class Repetido extends ErrorDominio {
  override readonly codigo = 409
}

export async function bitacora(payload: Payload, op: { quien?: number | null; de?: string | null; pagina?: number }): Promise<PaginaBitacora> {
  const donde = sql`WHERE true ${op.quien ? sql`AND b.usuario_id = ${op.quien}` : sql``} ${op.de ? sql`AND b.coleccion = ${op.de}` : sql``}`
  const pide = Math.max(1, Math.trunc(op.pagina ?? 1) || 1)
  const [t, personas] = await Promise.all([
    correr(payload, sql`SELECT COUNT(*) AS n FROM bitacora b ${donde}`),
    correr(payload, sql`SELECT id, nombre FROM usuarios WHERE rol IN (${sql.raw(PERSONAL.map((x) => `'${x}'`).join(','))}) ORDER BY nombre`),
  ])
  const total = n(t[0]?.n)
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const pagina = Math.min(pide, paginas)
  const r = await correr(payload, sql`SELECT id, nombre_usuario, accion, coleccion, documento, resumen, cambios, created_at FROM bitacora b ${donde} ORDER BY b.id DESC LIMIT ${POR_PAGINA} OFFSET ${(pagina - 1) * POR_PAGINA}`)
  return {
    q: '', pagina, paginas, total, quien: op.quien ?? null, de: op.de ?? null, personas: personas.map((x) => ({ id: n(x.id), nombre: x.nombre })),
    filas: r.map((m): Movimiento => ({ id: n(m.id), quien: m.nombre_usuario ?? 'Alguien', accion: m.accion, coleccion: m.coleccion ?? '', documento: m.documento, resumen: m.resumen ?? '', cambios: m.cambios, fecha: iso(m.created_at) })),
  }
}
