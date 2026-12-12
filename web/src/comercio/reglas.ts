/** Reglas puras de comercio portadas de S1 (legado/backend/app/application/use_cases). */
import { DatosInvalidos, StockInsuficiente, TransicionInvalida } from './errores'
import type {
  ConfigEnvio,
  Cotizacion,
  Cupon,
  DatosCliente,
  DatosEnvio,
  EstadoOrden,
  LineaSolicitada,
  Orden,
  ProductoVenta,
  ZonaEnvio,
} from './tipos'

export const MAX_POR_PRODUCTO = 20
export const MAX_LINEAS = 30
export const MINUTOS_APARTADO = 15

export function agrupar(lineas: LineaSolicitada[]): Map<number, number> {
  if (!lineas.length) throw new DatosInvalidos('El carrito está vacío')
  const agrupado = new Map<number, number>()
  for (const l of lineas) {
    if (!Number.isInteger(l.cantidad) || l.cantidad <= 0) throw new DatosInvalidos('La cantidad debe ser mayor a 0')
    if (!Number.isInteger(l.productoId)) throw new DatosInvalidos('Producto no válido')
    agrupado.set(l.productoId, (agrupado.get(l.productoId) ?? 0) + l.cantidad)
  }
  if (agrupado.size > MAX_LINEAS) throw new DatosInvalidos('Demasiados productos distintos en un solo pedido')
  for (const cantidad of agrupado.values()) {
    if (cantidad > MAX_POR_PRODUCTO) throw new DatosInvalidos(`Máximo ${MAX_POR_PRODUCTO} piezas por producto`)
  }
  return agrupado
}

/** Compara nombres de estado sin acentos ni mayúsculas: "Michoacán" = "michoacan". */
export const normalizar = (t: string) =>
  t.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

export function zonaPara(config: ConfigEnvio, estado?: string | null): ZonaEnvio | null {
  if (!estado) return null
  const e = normalizar(estado)
  return (config.zonas ?? []).find((z) => z.estados.some((x) => normalizar(x) === e)) ?? null
}

/** Envío por zona si el estado tiene una; si no, la tarifa general. */
export function calcularEnvio(config: ConfigEnvio, subtotalCentavos: number, estado?: string | null): number {
  const z = zonaPara(config, estado)
  const gratis = z ? z.gratisDesdeCentavos : config.gratisDesdeCentavos
  if (gratis != null && subtotalCentavos >= gratis) return 0
  return z ? z.costoCentavos : config.costoCentavos
}

const pesosTexto = (c: number) => `$${(c / 100).toLocaleString('es-MX', { minimumFractionDigits: c % 100 ? 2 : 0 })}`

/** Revisa que el cupón se pueda usar en este pedido. Lanza DatosInvalidos con el motivo. */
export function validarCupon(c: Cupon, subtotalCentavos: number, ahora: Date, usosDelCliente = 0): void {
  if (!c.activo) throw new DatosInvalidos('El cupón ya no está activo')
  if (c.desde && ahora < c.desde) throw new DatosInvalidos('El cupón todavía no está vigente')
  if (c.hasta && ahora > c.hasta) throw new DatosInvalidos('El cupón ya venció')
  if (c.usosMaximos != null && c.usos >= c.usosMaximos) throw new DatosInvalidos('El cupón ya se agotó')
  if (c.usosPorCliente != null && usosDelCliente >= c.usosPorCliente) throw new DatosInvalidos('Ya usaste este cupón')
  if (subtotalCentavos < c.minimoCentavos) throw new DatosInvalidos(`El cupón aplica en compras desde ${pesosTexto(c.minimoCentavos)}`)
}

/** Descuento sobre el subtotal, en centavos enteros y nunca mayor que el subtotal. */
export function descuentoDe(c: Cupon, subtotalCentavos: number): number {
  if (c.tipo === 'porcentaje') return Math.floor((subtotalCentavos * Math.min(Math.max(c.valor, 0), 100)) / 100)
  if (c.tipo === 'monto') return Math.min(Math.max(c.valor, 0), subtotalCentavos)
  return 0
}

export interface OpcionesCotizacion {
  /** Estado de la República del envío, para la zona. */
  estado?: string | null
  cupon?: Cupon | null
  usosDelCliente?: number
  ahora?: Date
}

/** El precio sale siempre de la base; del navegador solo se usan id, cantidad, estado y código de cupón. */
export function cotizar(lineas: LineaSolicitada[], productos: ProductoVenta[], envio: ConfigEnvio, op: OpcionesCotizacion = {}): Cotizacion {
  const agrupado = agrupar(lineas)
  const porId = new Map(productos.map((p) => [p.id, p]))
  const cotizadas = [...agrupado].map(([id, cantidad]) => {
    const p = porId.get(id)
    if (!p || !p.activo) throw new DatosInvalidos(`El producto ${id} no existe`)
    if (!p.ventaEnLinea) throw new DatosInvalidos(`${p.nombre} se pide por WhatsApp`)
    if (p.stock < cantidad) throw new StockInsuficiente(`Solo quedan ${p.stock} de ${p.nombre}`)
    return { productoId: p.id, nombre: p.nombre, precioUnitarioCentavos: p.precioCentavos, cantidad, subtotalCentavos: p.precioCentavos * cantidad }
  })
  const subtotal = cotizadas.reduce((n, l) => n + l.subtotalCentavos, 0)
  const c = op.cupon ?? null
  if (c) validarCupon(c, subtotal, op.ahora ?? new Date(), op.usosDelCliente ?? 0)
  const descuento = c ? descuentoDe(c, subtotal) : 0
  const envioCentavos = c?.tipo === 'envio_gratis' ? 0 : calcularEnvio(envio, subtotal - descuento, op.estado)
  const total = subtotal - descuento + envioCentavos
  if (total <= 0) throw new DatosInvalidos('El cupón no aplica a este pedido')
  return {
    lineas: cotizadas,
    subtotalCentavos: subtotal,
    descuentoCentavos: descuento,
    envioCentavos,
    totalCentavos: total,
    cupon: c ? { id: c.id, codigo: c.codigo, tipo: c.tipo } : null,
    zona: zonaPara(envio, op.estado)?.nombre ?? null,
    gratisDesdeCentavos: zonaPara(envio, op.estado)?.gratisDesdeCentavos ?? envio.gratisDesdeCentavos,
  }
}

export function validarCliente(c: DatosCliente, e: DatosEnvio): void {
  const campos: [string, string | undefined][] = [
    ['nombre', c.nombre], ['correo', c.email], ['teléfono', c.telefono], ['calle', e.calle],
    ['colonia', e.colonia], ['ciudad', e.ciudad], ['estado', e.estado], ['código postal', e.cp],
  ]
  const faltan = campos.filter(([, v]) => !(v ?? '').trim()).map(([n]) => n)
  if (faltan.length) throw new DatosInvalidos(`Faltan datos: ${faltan.join(', ')}`)
  if (!/^\S+@\S+\.\S+$/.test(c.email.trim())) throw new DatosInvalidos('El correo no es válido')
  if (!/^\d{5}$/.test(e.cp.trim())) throw new DatosInvalidos('El código postal debe tener 5 dígitos')
  if (c.telefono.replace(/\D/g, '').length < 10) throw new DatosInvalidos('El teléfono debe tener 10 dígitos')
}

/**
 * Pagado solo lo marca la pasarela. Cancelado es antes de pagar; después de pagar, el dinero
 * se devuelve y el pedido queda reembolsado.
 */
const TRANSICIONES: Record<EstadoOrden, EstadoOrden[]> = {
  pendiente: ['pagado', 'cancelado'],
  pagado: ['preparando', 'enviado', 'reembolsado'],
  preparando: ['enviado', 'reembolsado'],
  enviado: ['entregado', 'reembolsado'],
  entregado: ['reembolsado'],
  cancelado: [],
  reembolsado: [],
}

export const siguientes = (de: EstadoOrden): EstadoOrden[] => [...TRANSICIONES[de]]

export function validarTransicion(de: EstadoOrden, a: EstadoOrden): void {
  if (de === a) return
  if (!TRANSICIONES[de].includes(a)) throw new TransicionInvalida(`No se puede pasar de ${de} a ${a}`)
}

/** Cambia el estado, anota el historial y pone la fecha que corresponde. */
export function cambiarEstado(o: Orden, a: EstadoOrden, por: string, ahora: Date, nota: string | null = null): void {
  if (o.estado === a) return
  validarTransicion(o.estado, a)
  o.historial = [...(o.historial ?? []), { de: o.estado, a, por, fecha: ahora, nota }]
  o.estado = a
  if (a === 'pagado') {
    o.pagadoEn = ahora
    o.apartadoHasta = null
  }
  if (a === 'enviado') o.enviadoEn = ahora
  if (a === 'entregado') o.entregadoEn = ahora
}

/** Revisa un cambio hecho a mano desde el panel. El pago solo lo confirma la pasarela. */
export function validarCambioManual(de: EstadoOrden, a: EstadoOrden, paqueteria?: string | null, guia?: string | null): void {
  if (de === a) return
  if (a === 'pagado') throw new TransicionInvalida('El pago lo confirma PayPal o Stripe; no se marca a mano')
  validarTransicion(de, a)
  if (a === 'enviado' && (!paqueteria?.trim() || !guia?.trim())) {
    throw new TransicionInvalida('Para marcar como enviado escribe la paquetería y el número de guía')
  }
}

/** Al pasar a estos estados, las existencias apartadas vuelven al inventario (el producto no salió). */
export const devuelveExistencias = (de: EstadoOrden, a: EstadoOrden): boolean =>
  (a === 'cancelado' && de === 'pendiente') || (a === 'reembolsado' && (de === 'pagado' || de === 'preparando'))

export function marcarPagada(o: Orden, ahora: Date, por = 'Pasarela de pago'): void {
  cambiarEstado(o, 'pagado', por, ahora)
}

export function marcarEnviada(o: Orden, paqueteria: string, guia: string, ahora: Date, por = 'Tienda'): void {
  if (!paqueteria?.trim() || !guia?.trim()) {
    throw new TransicionInvalida('Para marcar como enviado hacen falta la paquetería y el número de guía')
  }
  validarTransicion(o.estado, 'enviado')
  o.paqueteria = paqueteria.trim()
  o.guia = guia.trim()
  cambiarEstado(o, 'enviado', por, ahora)
}

export function apartadoVencido(o: Orden, ahora: Date): boolean {
  return o.estado === 'pendiente' && o.apartadoHasta != null && o.apartadoHasta.getTime() < ahora.getTime()
}

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** 10 caracteres sin letras confusas; también sirve como llave para rastrear sin cuenta. */
export function nuevoFolio(aleatorio: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const bytes = aleatorio(10)
  return 'SH-' + Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join('')
}

export function pesosACentavos(pesos: number): number {
  return Math.round(pesos * 100)
}
