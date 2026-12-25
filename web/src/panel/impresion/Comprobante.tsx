/** Comprobante de compra para imprimir. */
import { ETIQUETAS_ESTADO } from '@/comercio/tipos'
import { pub } from '@/tienda/ruta'
import type { DetallePedido } from '../tipos'
import s from './impresion.module.css'

const LEYENDA = 'Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.'
const pesos = (c: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(c / 100)
const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Mexico_City' })

export function Comprobante({ p }: { p: DetallePedido }) {
  const pagado = p.historial.find((h) => h.a === 'pagado')?.fecha
  return (
    <>
      <header className={s.cabeza}>
        <img src={pub('/img/marca/logo-96.webp')} alt="" width={56} height={56} />
        <div>
          <h1 className={s.titulo}>Comprobante de compra</h1>
          <p>Sumar Herbal · Zapopan, Jalisco · WhatsApp 33 1616 0675</p>
        </div>
      </header>
      <dl className={s.datos}>
        <div><dt>Folio</dt><dd className={s.mono}>{p.folio}</dd></div>
        <div><dt>Fecha</dt><dd>{fecha.format(new Date(p.creado))}</dd></div>
        <div><dt>Estado</dt><dd>{ETIQUETAS_ESTADO[p.estado]}</dd></div>
        <div><dt>Pagado</dt><dd>{pagado ? fecha.format(new Date(pagado)) : 'Sin pago'}</dd></div>
        <div><dt>Cliente</dt><dd>{p.cliente}<br />{p.email}</dd></div>
        <div><dt>Envío a</dt><dd>{p.ciudad}, {p.estadoEnvio}</dd></div>
      </dl>
      <table className={s.tabla}>
        <thead>
          <tr><th scope="col">Producto</th><th scope="col" className={s.der}>Cantidad</th><th scope="col" className={s.der}>Precio</th><th scope="col" className={s.der}>Importe</th></tr>
        </thead>
        <tbody>
          {p.articulos.map((i) => (
            <tr key={i.id}>
              <td>{i.nombre}</td>
              <td className={s.num}>{i.cantidad}</td>
              <td className={s.num}>{pesos(i.precioCentavos)}</td>
              <td className={s.num}>{pesos(i.precioCentavos * i.cantidad)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><th scope="row" colSpan={3}>Subtotal</th><td className={s.num}>{pesos(p.subtotalCentavos)}</td></tr>
          {p.descuentoCentavos > 0 && (
            <tr><th scope="row" colSpan={3}>Descuento {p.cupon ? `(${p.cupon})` : ''}</th><td className={s.num}>−{pesos(p.descuentoCentavos)}</td></tr>
          )}
          <tr><th scope="row" colSpan={3}>Envío</th><td className={s.num}>{p.envioCentavos ? pesos(p.envioCentavos) : 'Gratis'}</td></tr>
          <tr className={s.total}><th scope="row" colSpan={3}>Total (IVA incluido)</th><td className={s.num}>{pesos(p.totalCentavos)}</td></tr>
        </tfoot>
      </table>
      <p className={s.nota}>Este comprobante no es una factura. {LEYENDA}</p>
    </>
  )
}
