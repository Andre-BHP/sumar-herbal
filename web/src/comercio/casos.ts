/**
 * Casos de uso de la tienda, portados de S1. Reglas:
 * - el total sale de la base; el navegador solo manda ids, cantidades y el folio;
 * - el stock se aparta al crear el pedido y se libera si vence el apartado;
 * - la orden pasa a pagada solo cuando la pasarela confirma y el monto coincide;
 * - capturar dos veces o recibir el mismo webhook dos veces no cambia nada.
 * Los correos se mandan después de confirmar la transacción.
 */
import { NoEncontrado, PagoRechazado, StockInsuficiente } from './errores'
import { apartadoVencido, cotizar, marcarPagada, MINUTOS_APARTADO, nuevoFolio, validarCliente } from './reglas'
import type { Almacen, Bitacora, Notificador, PasarelaPayPal, PasarelaStripe, Reloj, Tx } from './puertos'
import {
  MONEDA,
  type Cotizacion,
  type DatosCliente,
  type DatosEnvio,
  type EventoPago,
  type LineaSolicitada,
  type Orden,
  type Proveedor,
} from './tipos'

export async function cotizarCarrito(almacen: Almacen, lineas: LineaSolicitada[]): Promise<Cotizacion> {
  return almacen.transaccion(async (tx) => {
    const ids = lineas.map((l) => l.productoId)
    return cotizar(lineas, await tx.productosPorIds(ids), await tx.configEnvio())
  })
}

async function devolverStock(tx: Tx, o: Orden): Promise<void> {
  if (o.stockLiberado) return
  for (const i of o.items) await tx.devolver(i.productoId, i.cantidad)
  o.stockLiberado = true
}

async function cancelarYDevolver(tx: Tx, o: Orden): Promise<void> {
  o.estado = 'cancelada'
  await devolverStock(tx, o)
  await tx.guardarOrden(o)
}

export async function liberarVencidos(almacen: Almacen, reloj: Reloj): Promise<number> {
  return almacen.transaccion(async (tx) => {
    const vencidas = await tx.ordenesVencidas(reloj.ahora())
    for (const o of vencidas) await cancelarYDevolver(tx, o)
    return vencidas.length
  })
}

export interface DatosPedido {
  lineas: LineaSolicitada[]
  cliente: DatosCliente
  envio: DatosEnvio
  usuarioId?: number | null
  notas?: string | null
}

export async function crearPedido(almacen: Almacen, reloj: Reloj, d: DatosPedido, minutos = MINUTOS_APARTADO): Promise<Orden> {
  validarCliente(d.cliente, d.envio)
  await liberarVencidos(almacen, reloj)
  return almacen.transaccion(async (tx) => {
    const cot = cotizar(d.lineas, await tx.productosPorIds(d.lineas.map((l) => l.productoId)), await tx.configEnvio())
    for (const l of cot.lineas) {
      if (!(await tx.apartar(l.productoId, l.cantidad))) throw new StockInsuficiente(`Se acaba de agotar ${l.nombre}`)
    }
    const ahora = reloj.ahora()
    return tx.crearOrden({
      folio: nuevoFolio(),
      usuarioId: d.usuarioId ?? null,
      cliente: { nombre: d.cliente.nombre.trim(), email: d.cliente.email.trim().toLowerCase(), telefono: d.cliente.telefono.trim() },
      envio: {
        calle: d.envio.calle.trim(), colonia: d.envio.colonia.trim(), ciudad: d.envio.ciudad.trim(),
        estado: d.envio.estado.trim(), cp: d.envio.cp.trim(), referencias: (d.envio.referencias ?? '').trim(),
      },
      items: cot.lineas.map((l) => ({ productoId: l.productoId, nombre: l.nombre, precioUnitarioCentavos: l.precioUnitarioCentavos, cantidad: l.cantidad })),
      subtotalCentavos: cot.subtotalCentavos,
      envioCentavos: cot.envioCentavos,
      totalCentavos: cot.totalCentavos,
      estado: 'pendiente',
      paqueteria: null,
      guia: null,
      notas: d.notas?.trim() || null,
      apartadoHasta: new Date(ahora.getTime() + minutos * 60_000),
      stockLiberado: false,
      creadoEn: ahora,
      pagadoEn: null,
      enviadoEn: null,
    })
  })
}

async function ordenPagable(tx: Tx, folio: string, reloj: Reloj): Promise<Orden> {
  const o = await tx.ordenPorFolio(folio, true)
  if (!o) throw new NoEncontrado('Pedido no encontrado')
  if (o.estado !== 'pendiente') throw new PagoRechazado(`El pedido está ${o.estado}`)
  if (apartadoVencido(o, reloj.ahora())) throw new PagoRechazado('El apartado de tu pedido venció. Vuelve a intentarlo desde el carrito')
  return o
}

export async function pagarConPayPal(almacen: Almacen, paypal: PasarelaPayPal, reloj: Reloj, folio: string): Promise<string> {
  return almacen.transaccion(async (tx) => {
    const o = await ordenPagable(tx, folio, reloj)
    const id = await paypal.crearOrden(o.folio, o.totalCentavos, MONEDA)
    await tx.crearPago({ ordenId: o.id, proveedor: 'paypal', referencia: id, montoCentavos: o.totalCentavos, moneda: MONEDA, estado: 'creado', capturaId: null, detalle: null })
    return id
  })
}

export interface Servicios {
  almacen: Almacen
  notificador: Notificador
  reloj: Reloj
  log: Bitacora
}

export async function capturarPayPal(s: Servicios, paypal: PasarelaPayPal, paypalId: string): Promise<{ folio: string; estado: string }> {
  const r = await s.almacen.transaccion(async (tx) => {
    const pago = await tx.pagoPorReferencia('paypal', paypalId)
    if (!pago) throw new NoEncontrado('Pago no encontrado')
    const o = (await tx.ordenPorId(pago.ordenId, true))!
    if (pago.estado === 'capturado') {
      s.log.info(`[PayPal] Captura repetida de ${paypalId}; la orden ${o.folio} ya está ${o.estado}`)
      return { o, pagada: false, rechazo: null as string | null }
    }
    if (o.estado !== 'pendiente') throw new PagoRechazado(`El pedido está ${o.estado}`)
    const res = await paypal.capturar(paypalId)
    if (!res.completada) {
      pago.estado = 'fallido'
      pago.detalle = res.estadoProveedor
      await tx.guardarPago(pago)
      return { o, pagada: false, rechazo: 'PayPal no completó el pago' }
    }
    if (res.montoCentavos !== o.totalCentavos || res.moneda !== MONEDA) {
      pago.estado = 'monto_incorrecto'
      pago.capturaId = res.capturaId
      pago.detalle = `capturado ${res.montoCentavos} ${res.moneda}`
      await tx.guardarPago(pago)
      s.log.error(`[PayPal] Monto distinto en ${o.folio}: esperado ${o.totalCentavos}, capturado ${res.montoCentavos} ${res.moneda}`)
      return { o, pagada: false, rechazo: 'El monto pagado no coincide con el pedido', aviso: true }
    }
    pago.estado = 'capturado'
    pago.capturaId = res.capturaId
    await tx.guardarPago(pago)
    marcarPagada(o, s.reloj.ahora())
    await tx.guardarOrden(o)
    s.log.info(`[PayPal] Orden ${o.folio} pagada, captura ${res.capturaId}, ${res.montoCentavos} centavos`)
    return { o, pagada: true, rechazo: null }
  })
  if ('aviso' in r && r.aviso) await s.notificador.avisoTienda('Pago con monto distinto', `Revisar el pedido ${r.o.folio} en PayPal.`)
  if (r.rechazo) throw new PagoRechazado(r.rechazo)
  if (r.pagada) await s.notificador.pagoConfirmado(r.o)
  return { folio: r.o.folio, estado: r.o.estado }
}

export async function pagarConStripe(almacen: Almacen, stripe: PasarelaStripe, reloj: Reloj, folio: string): Promise<string> {
  return almacen.transaccion(async (tx) => {
    const o = await ordenPagable(tx, folio, reloj)
    const { id, clientSecret } = await stripe.crearIntento(o.folio, o.totalCentavos, MONEDA, o.cliente.email)
    const previo = await tx.pagoPorReferencia('stripe', id)
    if (!previo) {
      await tx.crearPago({ ordenId: o.id, proveedor: 'stripe', referencia: id, montoCentavos: o.totalCentavos, moneda: MONEDA, estado: 'creado', capturaId: null, detalle: null })
    }
    return clientSecret
  })
}

export type ResultadoEvento = 'repetido' | 'ignorado' | 'sin_cambios' | 'pagada' | 'monto_incorrecto' | 'sin_stock' | 'fallido' | 'reembolsado'

/** Webhooks ya verificados de PayPal y Stripe. */
export async function procesarEvento(s: Servicios, proveedor: Proveedor, ev: EventoPago): Promise<ResultadoEvento> {
  const etiqueta = proveedor === 'paypal' ? '[PayPal]' : '[Stripe]'
  const avisos: [string, string][] = []
  const r = await s.almacen.transaccion(async (tx): Promise<{ resultado: ResultadoEvento; o?: Orden }> => {
    if (await tx.existeEvento(proveedor, ev.eventoId)) return { resultado: 'repetido' }
    await tx.registrarEvento(proveedor, ev.eventoId, ev.tipo)
    const pago = ev.referencia ? await tx.pagoPorReferencia(proveedor, ev.referencia) : null
    if (!pago) {
      s.log.warn(`${etiqueta} Evento ${ev.tipo} sin pago conocido (ref ${ev.referencia})`)
      return { resultado: 'ignorado' }
    }
    const o = (await tx.ordenPorId(pago.ordenId, true))!
    const ahora = s.reloj.ahora()
    let resultado: ResultadoEvento = 'sin_cambios'

    if (ev.tipo === 'pago_completado' && pago.estado !== 'capturado') {
      const montoOk = ev.montoCentavos == null || (ev.montoCentavos === o.totalCentavos && (ev.moneda ?? MONEDA).toUpperCase() === MONEDA)
      if (!montoOk) {
        pago.estado = 'monto_incorrecto'
        pago.detalle = `capturado ${ev.montoCentavos} ${ev.moneda}`
        avisos.push(['Pago con monto distinto', `Revisar el pedido ${o.folio}.`])
        resultado = 'monto_incorrecto'
      } else if (o.estado === 'pendiente') {
        pago.estado = 'capturado'
        pago.capturaId = ev.capturaId ?? pago.capturaId
        marcarPagada(o, ahora)
        resultado = 'pagada'
      } else if (o.estado === 'cancelada' && o.stockLiberado) {
        // Llegó el pago después de vencer el apartado: se vuelve a apartar si todavía hay.
        const apartados: typeof o.items = []
        for (const i of o.items) {
          if (await tx.apartar(i.productoId, i.cantidad)) apartados.push(i)
          else break
        }
        if (apartados.length === o.items.length) {
          pago.estado = 'capturado'
          o.estado = 'pagada'
          o.stockLiberado = false
          o.pagadoEn = ahora
          o.apartadoHasta = null
          resultado = 'pagada'
        } else {
          for (const i of apartados) await tx.devolver(i.productoId, i.cantidad)
          pago.estado = 'capturado_sin_stock'
          avisos.push(['Pago sin stock', `El pedido ${o.folio} se pagó después de vencer y ya no hay stock. Reembolsar.`])
          resultado = 'sin_stock'
        }
      }
    } else if (ev.tipo === 'pago_fallido' && pago.estado === 'creado') {
      pago.estado = 'fallido'
      resultado = 'fallido'
    } else if (ev.tipo === 'pago_reembolsado' && pago.estado !== 'reembolsado') {
      pago.estado = 'reembolsado'
      if (o.estado === 'pagada') {
        o.estado = 'cancelada'
        await devolverStock(tx, o)
      }
      avisos.push(['Reembolso', `Se reembolsó el pedido ${o.folio}.`])
      resultado = 'reembolsado'
    }
    await tx.guardarPago(pago)
    await tx.guardarOrden(o)
    s.log.info(`${etiqueta} Evento ${ev.tipo} de ${o.folio}: ${resultado}`)
    return { resultado, o }
  })
  for (const [asunto, texto] of avisos) await s.notificador.avisoTienda(asunto, texto)
  if (r.resultado === 'pagada' && r.o) await s.notificador.pagoConfirmado(r.o)
  return r.resultado
}

export async function rastrear(almacen: Almacen, folio: string, email: string): Promise<Orden> {
  return almacen.transaccion(async (tx) => {
    const o = await tx.ordenPorFolio(folio.trim().toUpperCase())
    if (!o || o.cliente.email !== email.trim().toLowerCase()) throw new NoEncontrado('No encontramos un pedido con ese folio y correo')
    return o
  })
}
