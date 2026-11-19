/** Núcleo de comercio: tipos del dominio. Sin dependencias de Payload ni de Next. Dinero en centavos (enteros). */

export const LINEAS = ['Microdosis', 'Tinturas', 'CBD', 'Aromaterapia', 'Cuidado personal'] as const
export type Linea = (typeof LINEAS)[number]

export const ESTADOS = ['pendiente', 'pagada', 'enviada', 'entregada', 'cancelada'] as const
export type EstadoOrden = (typeof ESTADOS)[number]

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
  envioCentavos: number
  totalCentavos: number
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
  envioCentavos: number
  totalCentavos: number
  estado: EstadoOrden
  paqueteria: string | null
  guia: string | null
  notas: string | null
  apartadoHasta: Date | null
  stockLiberado: boolean
  creadoEn: Date
  pagadoEn: Date | null
  enviadoEn: Date | null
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
