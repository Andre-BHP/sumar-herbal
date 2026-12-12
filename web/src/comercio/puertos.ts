/** Puertos: lo que el núcleo necesita del mundo. Payload, PayPal, Stripe y Resend los implementan. */
import type {
  ConfigEnvio,
  Cupon,
  EventoPago,
  Orden,
  OrdenNueva,
  Pago,
  ProductoVenta,
  Proveedor,
  ResultadoCaptura,
} from './tipos'

/** Operaciones dentro de una transacción de base de datos. */
export interface Tx {
  productosPorIds(ids: number[]): Promise<ProductoVenta[]>
  /** Resta stock de forma atómica solo si alcanza. */
  apartar(productoId: number, cantidad: number): Promise<boolean>
  devolver(productoId: number, cantidad: number): Promise<void>
  configEnvio(): Promise<ConfigEnvio>
  crearOrden(o: OrdenNueva): Promise<Orden>
  ordenPorFolio(folio: string, bloquear?: boolean): Promise<Orden | null>
  ordenPorId(id: number, bloquear?: boolean): Promise<Orden | null>
  guardarOrden(o: Orden): Promise<void>
  ordenesVencidas(ahora: Date): Promise<Orden[]>
  pagoPorReferencia(proveedor: Proveedor, referencia: string): Promise<Pago | null>
  crearPago(p: Omit<Pago, 'id'>): Promise<Pago>
  guardarPago(p: Pago): Promise<void>
  existeEvento(proveedor: Proveedor, eventoId: string): Promise<boolean>
  registrarEvento(proveedor: Proveedor, eventoId: string, tipo: string): Promise<void>
  /** Código en mayúsculas. */
  cuponPorCodigo(codigo: string): Promise<Cupon | null>
  /** Suma un uso de forma atómica solo si no se ha agotado. */
  usarCupon(cuponId: number): Promise<boolean>
  devolverCupon(cuponId: number): Promise<void>
  /** Pedidos de este correo con el cupón, sin contar cancelados. */
  usosCuponCliente(cuponId: number, email: string): Promise<number>
}

export interface Almacen {
  /** Ejecuta todo en una transacción: si `fn` lanza, se revierte. */
  transaccion<T>(fn: (tx: Tx) => Promise<T>): Promise<T>
}

export interface PasarelaPayPal {
  crearOrden(folio: string, montoCentavos: number, moneda: string): Promise<string>
  capturar(paypalOrdenId: string): Promise<ResultadoCaptura>
  /** Verifica la firma con PayPal; null si no es válida o no interesa. */
  leerWebhook(encabezados: Record<string, string>, cuerpo: string): Promise<EventoPago | null>
}

export interface PasarelaStripe {
  crearIntento(folio: string, montoCentavos: number, moneda: string, email: string): Promise<{ id: string; clientSecret: string }>
  leerWebhook(cuerpo: string, firma: string): Promise<EventoPago | null>
}

export interface Notificador {
  pagoConfirmado(o: Orden): Promise<void>
  /** Preparando, enviado, entregado, cancelado o reembolsado. */
  estadoCambiado(o: Orden): Promise<void>
  avisoTienda(asunto: string, texto: string): Promise<void>
}

export interface Reloj {
  ahora(): Date
}

export interface Bitacora {
  info(mensaje: string, ...datos: unknown[]): void
  warn(mensaje: string, ...datos: unknown[]): void
  error(mensaje: string, ...datos: unknown[]): void
}
