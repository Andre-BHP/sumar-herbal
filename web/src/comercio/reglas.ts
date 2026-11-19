/** Reglas puras de comercio portadas de S1 (legado/backend/app/application/use_cases). */
import { DatosInvalidos, StockInsuficiente, TransicionInvalida } from './errores'
import type {
  ConfigEnvio,
  Cotizacion,
  DatosCliente,
  DatosEnvio,
  EstadoOrden,
  LineaSolicitada,
  Orden,
  ProductoVenta,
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

export function calcularEnvio(config: ConfigEnvio, subtotalCentavos: number): number {
  if (config.gratisDesdeCentavos != null && subtotalCentavos >= config.gratisDesdeCentavos) return 0
  return config.costoCentavos
}

/** El precio sale siempre de la base; del navegador solo se usan id y cantidad. */
export function cotizar(lineas: LineaSolicitada[], productos: ProductoVenta[], envio: ConfigEnvio): Cotizacion {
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
  const envioCentavos = calcularEnvio(envio, subtotal)
  return { lineas: cotizadas, subtotalCentavos: subtotal, envioCentavos, totalCentavos: subtotal + envioCentavos }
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

const TRANSICIONES: Record<EstadoOrden, EstadoOrden[]> = {
  pendiente: ['pagada', 'cancelada'],
  pagada: ['enviada', 'cancelada'],
  enviada: ['entregada'],
  entregada: [],
  cancelada: [],
}

export function validarTransicion(de: EstadoOrden, a: EstadoOrden): void {
  if (de === a) return
  if (!TRANSICIONES[de].includes(a)) throw new TransicionInvalida(`No se puede pasar de ${de} a ${a}`)
}

export function marcarPagada(o: Orden, ahora: Date): void {
  validarTransicion(o.estado, 'pagada')
  o.estado = 'pagada'
  o.pagadoEn = ahora
  o.apartadoHasta = null
}

export function marcarEnviada(o: Orden, paqueteria: string, guia: string, ahora: Date): void {
  if (!paqueteria?.trim() || !guia?.trim()) {
    throw new TransicionInvalida('Para marcar como enviada hacen falta la paquetería y el número de guía')
  }
  validarTransicion(o.estado, 'enviada')
  o.estado = 'enviada'
  o.paqueteria = paqueteria.trim()
  o.guia = guia.trim()
  o.enviadoEn = ahora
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
