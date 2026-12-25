/** Lo que las pantallas del panel reciben: datos ya recortados, sin documentos completos de Payload. */
import type { EstadoOrden } from '../comercio/tipos'
import type { Rol } from '../payload/permisos'

export interface Persona {
  id: number
  nombre: string
  rol: Rol
}

export interface Articulo {
  id: number
  nombre: string
  cantidad: number
  linea: string
  foto: string | null
}

export interface FilaPedido {
  id: number
  folio: string
  estado: EstadoOrden
  cliente: string
  telefono: string
  ciudad: string
  estadoEnvio: string
  totalCentavos: number
  /** Desde cuándo está en este estado (pago, envío, entrega o alta), en ISO. */
  desde: string
  creado: string
  piezas: number
  articulos: Articulo[]
  paqueteria: string
  guia: string
}

export interface Paso {
  a: EstadoOrden
  por: string
  fecha: string
  nota: string | null
}

export interface DetallePedido extends Omit<FilaPedido, 'articulos'> {
  articulos: (Articulo & { precioCentavos: number })[]
  email: string
  calle: string
  colonia: string
  cp: string
  referencias: string
  notas: string
  subtotalCentavos: number
  descuentoCentavos: number
  envioCentavos: number
  cupon: string | null
  historial: Paso[]
  pago: { proveedor: string; referencia: string } | null
}

export interface Periodo {
  centavos: number
  pedidos: number
  anterior: number
}

export interface Dia {
  /** AAAA-MM-DD en la hora de Guadalajara. */
  dia: string
  centavos: number
  pedidos: number
}

export interface Movimiento {
  id: number
  quien: string
  accion: string
  coleccion: string
  documento: string | null
  resumen: string
  cambios: Record<string, [unknown, unknown]> | null
  fecha: string
}

export interface DatosHoy {
  porPreparar: { total: number; filas: FilaPedido[] }
  porEnviar: { total: number; filas: FilaPedido[] }
  hoy: Periodo
  semana: Periodo
  mes: Periodo
  dias: Dia[]
  bajas: { id: number; nombre: string; linea: string; foto: string | null; stock: number; minimo: number }[]
  vendidos: { id: number; nombre: string; linea: string; foto: string | null; piezas: number }[]
  movimientos: Movimiento[] | null
}

export const VISTAS = ['preparar', 'enviar', 'enviados', 'todos'] as const
export type Vista = (typeof VISTAS)[number]

export interface PaginaPedidos {
  vista: Vista
  q: string
  pagina: number
  paginas: number
  total: number
  cuentas: Record<Vista, number>
  filas: FilaPedido[]
}
