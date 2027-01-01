/** Lo que las pantallas del panel reciben: datos ya recortados, sin documentos completos de Payload. */
import type { EstadoOrden, LINEAS, TipoCupon } from '../comercio/tipos'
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

export type Linea = (typeof LINEAS)[number]
export type FiltroProductos = 'todos' | 'poco' | 'incompletos' | Linea

export interface FilaProducto {
  id: number
  nombre: string
  slug: string
  linea: Linea
  presentacion: string
  /** En pesos, como lo guarda la tienda. */
  precio: number
  stock: number
  minimo: number
  activo: boolean
  enLinea: boolean
  foto: string | null
  fotoId: number | null
  /** Lo que le falta a la ficha: «la foto», «la presentación», «los ingredientes». */
  falta: string[]
}

export interface FichaProducto extends FilaProducto {
  descripcion: string
  objetivo: string
  modoUso: string
  ingredientes: string
  destacado: boolean
  varianteDe: number | null
  /** Cuándo se guardó por última vez, para no pisar lo que cambió otra persona. */
  version: string
}

interface Pagina<T> {
  q: string
  pagina: number
  paginas: number
  total: number
  filas: T[]
}
export interface PaginaProductos extends Pagina<FilaProducto> {
  filtro: FiltroProductos
  cuentas: Record<FiltroProductos, number>
}

export interface ClienteFila {
  clave: string
  nombre: string
  telefono: string
  lugar: string
  pedidos: number
  totalCentavos: number
  ultimo: string
  cuenta: boolean
}
export interface PaginaClientes extends Pagina<ClienteFila> {
  orden: 'recientes' | 'compran'
}
export interface DetalleCliente extends ClienteFila {
  email: string
  desde: string
  compras: { id: number; folio: string; estado: EstadoOrden; totalCentavos: number; creado: string; articulos: Articulo[] }[]
  lleva: { id: number; nombre: string; linea: string; foto: string | null; piezas: number }[]
}

export interface ResultadosBusqueda {
  pedidos: { id: number; folio: string; cliente: string; estado: EstadoOrden }[]
  productos: { id: number; nombre: string; linea: string; foto: string | null; stock: number }[]
  clientes: { clave: string; nombre: string; pedidos: number }[]
}

export interface Cupon {
  id: number
  codigo: string
  tipo: TipoCupon
  valor: number
  minimo: number
  usosMaximos: number | null
  usosPorCliente: number | null
  desde: string
  hasta: string
  usos: number
  activo: boolean
  nota: string
  descontadoCentavos: number
}
export interface Zona {
  nombre: string
  costo: number
  gratisDesde: number | null
  estados: string[]
}
export interface TarifaEnvio {
  costo: number
  gratisDesde: number | null
  paqueteria: string
  zonas: Zona[]
}
export interface Integrante {
  id: number
  nombre: string
  email: string
  rol: Rol
  ultima: string
  pausada: boolean
}
export interface PaginaBitacora extends Pagina<Movimiento> {
  quien: number | null
  de: string | null
  personas: { id: number; nombre: string }[]
}
