/** Llamadas del navegador a /api/tienda. */
import type { Cotizacion } from '@/comercio/tipos'
import { pesosACentavos } from '@/comercio/reglas'
import type { VistaPedido } from '@/servicios/vistas'
import type { Agregable } from './carrito'

export class ErrorApi extends Error {
  constructor(public estado: number, mensaje: string) {
    super(mensaje)
  }
}

async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response
  try {
    r = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) }, credentials: 'same-origin' })
  } catch {
    throw new ErrorApi(0, 'No hay conexión con la tienda. Revisa tu internet e intenta de nuevo.')
  }
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new ErrorApi(r.status, typeof d?.detail === 'string' ? d.detail : d?.errors?.[0]?.message ?? 'Algo salió mal. Intenta de nuevo.')
  return d as T
}

const post = <T>(url: string, cuerpo: unknown) => pedir<T>(url, { method: 'POST', body: JSON.stringify(cuerpo) })

export interface DatosPedidoNav {
  lineas: { productoId: number; cantidad: number }[]
  cliente: { nombre: string; email: string; telefono: string }
  envio: { calle: string; colonia: string; ciudad: string; estado: string; cp: string; referencias: string }
  cupon?: string
}

export const api = {
  cotizar: (lineas: DatosPedidoNav['lineas'], extras: { estado?: string; cupon?: string; email?: string } = {}) =>
    post<Cotizacion>('/api/tienda/cotizar', { lineas, ...extras }),
  crearPedido: (d: DatosPedidoNav) => post<VistaPedido>('/api/tienda/pedido', d),
  rastrear: (folio: string, email: string) => post<VistaPedido>('/api/tienda/rastrear', { folio, email }),
  configPagos: () => pedir<{ paypalClientId: string | null; stripeLlavePublicable: string | null }>('/api/tienda/pagos'),
  paypalOrden: (folio: string) => post<{ id: string }>('/api/tienda/paypal/orden', { folio }),
  paypalCapturar: (id: string) => post<{ folio: string; estado: string }>(`/api/tienda/paypal/capturar/${encodeURIComponent(id)}`, {}),
  stripeIntento: (folio: string) => post<{ clientSecret: string }>('/api/tienda/stripe/intento', { folio }),
  stripeSimulado: (folio: string) => post<{ resultado: string }>('/api/tienda/stripe/simular', { folio }),
  guardarDirecciones: (id: number, direcciones: unknown[]) => pedir(`/api/usuarios/${id}`, { method: 'PATCH', body: JSON.stringify({ direcciones }) }),
  envio: () => pedir<{ costo: number; gratisDesde: number | null }>('/api/globals/envio'),
  misPedidos: () => pedir<VistaPedido[]>('/api/tienda/mis-pedidos'),
  /** Lo que la tienda vende hoy de estos productos: precio y existencias actuales. */
  productos: async (ids: number[]): Promise<Agregable[]> => {
    const q = new URLSearchParams({ 'where[id][in]': ids.join(','), 'where[ventaEnLinea][equals]': 'true', 'where[activo][equals]': 'true', depth: '1', limit: '50' })
    const { docs } = await pedir<{ docs: { id: number; slug: string; nombre: string; precio: number; stock: number; foto?: { url?: string; sizes?: { chica?: { url?: string } } } | null }[] }>(`/api/productos?${q}`)
    return docs.map((p) => ({ id: p.id, slug: p.slug, nombre: p.nombre, precioCentavos: pesosACentavos(p.precio), stock: p.stock, foto: p.foto?.url ? { chica: p.foto.sizes?.chica?.url ?? p.foto.url } : null }))
  },
  yo: () => pedir<{ user: { id: number; nombre: string; email: string; rol: string; telefono?: string; direcciones?: { alias?: string | null; predeterminada?: boolean | null; calle: string; colonia: string; ciudad: string; estado: string; cp: string; referencias?: string | null }[] | null } | null }>('/api/usuarios/me'),
  entrar: (email: string, password: string) => post<{ user: { nombre: string; rol: string } }>('/api/usuarios/login', { email, password }),
  salir: () => post('/api/usuarios/logout', {}),
  registrar: (nombre: string, email: string, password: string) => post('/api/usuarios', { nombre, email, password }),
}

export function recordarPedido(folio: string, email: string) {
  try {
    sessionStorage.setItem('sumar.pedido', JSON.stringify({ folio, email }))
  } catch {
    /* sin almacenamiento */
  }
}

export function pedidoRecordado(folio: string): string | null {
  try {
    const d = JSON.parse(sessionStorage.getItem('sumar.pedido') ?? 'null')
    return d?.folio === folio ? d.email : null
  } catch {
    return null
  }
}
