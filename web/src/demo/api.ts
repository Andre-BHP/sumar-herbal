/**
 * API simulada de la demostración estática (GitHub Pages): reemplaza a src/tienda/api.ts al compilar con
 * scripts/demo-pages.mjs. No hay servidor: cotiza con las mismas reglas puras de la tienda (src/comercio/reglas),
 * guarda los pedidos en este navegador y nunca cobra. Sin llaves ni llamadas a pasarelas.
 */
import { cotizar, nuevoFolio } from '@/comercio/reglas'
import type { Cotizacion, Cupon } from '@/comercio/tipos'
import type { VistaPedido } from '@/servicios/vistas'
import { CATALOGO_DEMO } from '@/demo/catalogo'
import datos from '@/demo/catalogo.json'

export class ErrorApi extends Error {
  constructor(
    public estado: number,
    mensaje: string,
  ) {
    super(mensaje)
  }
}

export interface DatosPedidoNav {
  lineas: { productoId: number; cantidad: number }[]
  cliente: { nombre: string; email: string; telefono: string }
  envio: { calle: string; colonia: string; ciudad: string; estado: string; cp: string; referencias: string }
  cupon?: string
}

const CUPONES: Record<string, Cupon> = {
  BIENVENIDA: { id: 1, codigo: 'BIENVENIDA', tipo: 'porcentaje', valor: 10, minimoCentavos: 0, desde: null, hasta: null, usosMaximos: null, usos: 0, usosPorCliente: null, activo: true } as Cupon,
}
const SIN_CUENTAS = 'Por ahora atendemos los pedidos por WhatsApp. Escríbenos y te ayudamos con gusto.'
const CLAVE = 'sumar.demo.pedidos'

const espera = <T>(v: T, ms = 350) => new Promise<T>((r) => setTimeout(() => r(v), ms))
const productos = () => CATALOGO_DEMO.map((p) => ({ id: p.id, nombre: p.nombre, precioCentavos: p.precioCentavos, stock: p.stock, ventaEnLinea: p.ventaEnLinea, activo: true }))

function cuponDe(codigo?: string): Cupon | null {
  if (!codigo) return null
  const c = CUPONES[codigo.trim().toUpperCase()]
  if (!c) throw new ErrorApi(400, 'Ese cupón no existe')
  return c
}

function calcular(lineas: DatosPedidoNav['lineas'], extras: { estado?: string; cupon?: string } = {}): Cotizacion {
  try {
    return cotizar(lineas, productos(), datos.envio, { estado: extras.estado, cupon: cuponDe(extras.cupon) })
  } catch (e) {
    if (e instanceof ErrorApi) throw e
    throw new ErrorApi(400, (e as Error).message)
  }
}

function guardados(): Record<string, VistaPedido & { email: string }> {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? '{}')
  } catch {
    return {}
  }
}
function guardar(p: VistaPedido & { email: string }) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ ...guardados(), [p.folio]: p }))
  } catch {
    /* sin almacenamiento */
  }
}
function pagar(folio: string) {
  const p = guardados()[folio]
  if (!p) throw new ErrorApi(404, 'No encontramos ese pedido')
  const ahora = new Date().toISOString()
  guardar({ ...p, estado: 'pagado', pagadoEn: ahora, apartadoHasta: null, historial: [...p.historial, { a: 'pagado', fecha: ahora }] })
}
const sinEmail = ({ email: _e, ...v }: VistaPedido & { email: string }): VistaPedido => v

export const api = {
  productos: async (ids: number[]) => espera(CATALOGO_DEMO.filter((p) => ids.includes(p.id) && p.ventaEnLinea), 150),
  cotizar: async (lineas: DatosPedidoNav['lineas'], extras: { estado?: string; cupon?: string; email?: string } = {}) => espera(calcular(lineas, extras), 150),
  crearPedido: async (d: DatosPedidoNav): Promise<VistaPedido> => {
    const c = calcular(d.lineas, { estado: d.envio.estado, cupon: d.cupon })
    const ahora = new Date()
    const v = {
      folio: nuevoFolio(),
      estado: 'pendiente',
      clienteNombre: d.cliente.nombre,
      items: c.lineas.map((l) => ({ productoId: l.productoId, nombre: l.nombre, precioUnitarioCentavos: l.precioUnitarioCentavos, cantidad: l.cantidad, subtotalCentavos: l.subtotalCentavos })),
      subtotalCentavos: c.subtotalCentavos,
      descuentoCentavos: c.descuentoCentavos,
      cuponCodigo: c.cupon?.codigo ?? null,
      envioCentavos: c.envioCentavos,
      totalCentavos: c.totalCentavos,
      envioCiudad: d.envio.ciudad,
      envioEstado: d.envio.estado,
      paqueteria: null,
      guia: null,
      apartadoHasta: new Date(ahora.getTime() + 15 * 60_000).toISOString(),
      creadoEn: ahora.toISOString(),
      pagadoEn: null,
      enviadoEn: null,
      entregadoEn: null,
      historial: [{ a: 'pendiente', fecha: ahora.toISOString() }],
    } as unknown as VistaPedido
    guardar({ ...v, email: d.cliente.email.trim().toLowerCase() })
    return espera(v)
  },
  rastrear: async (folio: string, email: string): Promise<VistaPedido> => {
    const p = guardados()[folio.trim().toUpperCase()]
    if (!p || p.email !== email.trim().toLowerCase()) throw new ErrorApi(404, 'No encontramos un pedido con ese folio y correo.')
    return espera(sinEmail(p))
  },
  configPagos: async () => ({ paypalClientId: null as string | null, stripeLlavePublicable: null as string | null }),
  paypalOrden: async (folio: string) => espera({ id: folio }),
  paypalCapturar: async (id: string) => {
    pagar(id)
    return espera({ folio: id, estado: 'pagado' })
  },
  stripeIntento: async (_folio: string): Promise<{ clientSecret: string }> => {
    throw new ErrorApi(400, 'Sin pagos reales en la demostración')
  },
  stripeSimulado: async (folio: string) => {
    pagar(folio)
    return espera({ resultado: 'pagado' })
  },
  guardarDirecciones: async (_id: number, _direcciones: unknown[]) => {
    throw new ErrorApi(401, SIN_CUENTAS)
  },
  envio: async () => ({ costo: datos.envio.costoCentavos / 100, gratisDesde: datos.envio.gratisDesdeCentavos == null ? null : datos.envio.gratisDesdeCentavos / 100 }),
  misPedidos: async (): Promise<VistaPedido[]> => [],
  yo: async () => ({ user: null }) as { user: null | { id: number; nombre: string; email: string; rol: string; telefono?: string; direcciones?: { alias?: string | null; predeterminada?: boolean | null; calle: string; colonia: string; ciudad: string; estado: string; cp: string; referencias?: string | null }[] | null } },
  entrar: async (_email: string, _password: string): Promise<{ user: { nombre: string; rol: string } }> => {
    throw new ErrorApi(401, SIN_CUENTAS)
  },
  salir: async () => ({}),
  registrar: async (_nombre: string, _email: string, _password: string) => {
    throw new ErrorApi(401, SIN_CUENTAS)
  },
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
