import type { Orden } from '../comercio/tipos'

/** Lo que el cliente puede ver de su pedido (sin dirección completa ni teléfono). */
export function vistaPedido(o: Orden) {
  return {
    folio: o.folio,
    estado: o.estado,
    clienteNombre: o.cliente.nombre,
    items: o.items.map((i) => ({ ...i, subtotalCentavos: i.precioUnitarioCentavos * i.cantidad })),
    subtotalCentavos: o.subtotalCentavos,
    envioCentavos: o.envioCentavos,
    totalCentavos: o.totalCentavos,
    envioCiudad: o.envio.ciudad,
    envioEstado: o.envio.estado,
    paqueteria: o.paqueteria,
    guia: o.guia,
    apartadoHasta: o.apartadoHasta?.toISOString() ?? null,
    creadoEn: o.creadoEn.toISOString(),
    pagadoEn: o.pagadoEn?.toISOString() ?? null,
    enviadoEn: o.enviadoEn?.toISOString() ?? null,
  }
}

export type VistaPedido = ReturnType<typeof vistaPedido>
