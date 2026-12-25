/** Núcleo de comercio: tipos del dominio. Sin dependencias de Payload ni de Next. Dinero en centavos (enteros). */

export const LINEAS = ['Microdosis', 'Tinturas', 'CBD', 'Aromaterapia', 'Cuidado personal'] as const
export type Linea = (typeof LINEAS)[number]

export const ESTADOS = ['pendiente', 'pagado', 'preparando', 'enviado', 'entregado', 'cancelado', 'reembolsado'] as const
export type EstadoOrden = (typeof ESTADOS)[number]

/** Un renglón del historial del pedido: quién lo movió, de qué estado a cuál y cuándo. */
export interface CambioEstado {
  de: EstadoOrden | null
  a: EstadoOrden
  por: string
  fecha: Date
  nota: string | null
}

export const TIPOS_CUPON = ['porcentaje', 'monto', 'envio_gratis'] as const
export type TipoCupon = (typeof TIPOS_CUPON)[number]

/** Cupón. En `monto` el valor va en centavos; en `porcentaje`, de 1 a 100. */
export interface Cupon {
  id: number
  codigo: string
  tipo: TipoCupon
  valor: number
  minimoCentavos: number
  desde: Date | null
  hasta: Date | null
  usosMaximos: number | null
  usos: number
  usosPorCliente: number | null
  activo: boolean
}

/** Zona de envío: un grupo de estados de la República con su propia tarifa. */
export interface ZonaEnvio {
  nombre: string
  estados: string[]
  costoCentavos: number
  gratisDesdeCentavos: number | null
}

export const MONEDA = 'MXN'

export interface ProductoVenta {
  id: number
  nombre: string
  precioCentavos: number
  stock: number
  ventaEnLinea: boolean
  activo: boolean
}

export interface LineaSolicitada {
  productoId: number
  cantidad: number
}

export interface LineaCotizada {
  productoId: number
  nombre: string
  precioUnitarioCentavos: number
  cantidad: number
  subtotalCentavos: number
}

export interface Cotizacion {
  lineas: LineaCotizada[]
  subtotalCentavos: number
  descuentoCentavos: number
  envioCentavos: number
  totalCentavos: number
  cupon: { id: number; codigo: string; tipo: TipoCupon } | null
  zona: string | null
  /** Desde qué subtotal (ya con descuento) el envío sale gratis en esta zona; null si nunca. */
  gratisDesdeCentavos: number | null
}

export interface DatosCliente {
  nombre: string
  email: string
  telefono: string
}

export interface DatosEnvio {
  calle: string
  colonia: string
  ciudad: string
  estado: string
  cp: string
  referencias?: string
}

export interface ItemOrden {
  productoId: number
  nombre: string
  precioUnitarioCentavos: number
  cantidad: number
}

export interface Orden {
  id: number
  folio: string
  usuarioId: number | null
  cliente: DatosCliente
  envio: DatosEnvio
  items: ItemOrden[]
  subtotalCentavos: number
  descuentoCentavos: number
  envioCentavos: number
  totalCentavos: number
  cuponId: number | null
  cuponCodigo: string | null
  estado: EstadoOrden
  historial: CambioEstado[]
  paqueteria: string | null
  guia: string | null
  notas: string | null
  apartadoHasta: Date | null
  stockLiberado: boolean
  creadoEn: Date
  pagadoEn: Date | null
  enviadoEn: Date | null
  entregadoEn: Date | null
}

export type OrdenNueva = Omit<Orden, 'id'>

export type Proveedor = 'paypal' | 'stripe'
export type EstadoPago = 'creado' | 'capturado' | 'fallido' | 'reembolsado' | 'monto_incorrecto' | 'capturado_sin_stock'

export interface Pago {
  id: number
  ordenId: number
  proveedor: Proveedor
  referencia: string
  montoCentavos: number
  moneda: string
  estado: EstadoPago
  capturaId: string | null
  detalle: string | null
}

export interface ConfigEnvio {
  costoCentavos: number
  gratisDesdeCentavos: number | null
  zonas?: ZonaEnvio[]
}

export interface ResultadoCaptura {
  completada: boolean
  montoCentavos: number
  moneda: string
  capturaId: string | null
  estadoProveedor: string
}

export type TipoEvento = 'pago_completado' | 'pago_fallido' | 'pago_reembolsado'

export interface EventoPago {
  eventoId: string
  tipo: TipoEvento
  referencia: string | null
  montoCentavos?: number | null
  moneda?: string | null
  capturaId?: string | null
}

/** Como se leen en el panel, el comprobante y el Excel. */
export const ETIQUETAS_ESTADO: Record<EstadoOrden, string> = {
  pendiente: 'Pendiente de pago',
  pagado: 'Pagado, por preparar',
  preparando: 'Preparando',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
}

export const ESTADOS_MX = [
  'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua', 'Ciudad de México',
  'Coahuila', 'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero', 'Hidalgo', 'Jalisco', 'Michoacán',
  'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla', 'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa',
  'Sonora', 'Tabasco', 'Tamaulipas', 'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas',
] as const
