/**
 * Comprobante de compra y etiqueta de envío listos para imprimir. Solo el personal con permiso
 * de leer pedidos; se revisa en el servidor.
 */
import config from '@payload-config'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { docAOrden } from '@/servicios/almacen-payload'
import { ETIQUETAS_ESTADO } from '@/payload/colecciones/pedidos'
import { puede } from '@/payload/permisos'
import { Imprimir } from './Imprimir'
import s from './impresion.module.css'

const LEYENDA = 'Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.'
const pesos = (c: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(c / 100)
const fecha = new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Mexico_City' })

export default async function PaginaImpresion({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ doc?: string }> }) {
  const { id } = await params
  const { doc } = await searchParams
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) redirect(`/admin/login?redirect=/panel/pedido/${id}`)
  if (!puede((user as { rol?: string }).rol, 'pedidos', 'leer')) notFound()
  if (!/^\d+$/.test(id)) notFound()
  const d = await payload.findByID({ collection: 'pedidos', id: Number(id), depth: 0, overrideAccess: true, disableErrors: true })
  if (!d) notFound()
  const o = docAOrden(d as never)
  const envio = (await payload.findGlobal({ slug: 'envio', depth: 0 })) as { paqueteria?: string }

  if (doc === 'guia') {
    return (
      <main className={s.hoja}>
        <Imprimir />
        <section className={s.etiqueta} aria-label="Etiqueta de envío">
          <p className={s.remite}>
            <strong>Remite:</strong> Sumar Herbal · Zapopan, Jalisco · WhatsApp 33 1616 0675
          </p>
          <p className={s.para}>Para</p>
          <p className={s.nombre}>{o.cliente.nombre}</p>
          <p className={s.direccion}>
            {o.envio.calle}
            <br />
            Col. {o.envio.colonia}, C.P. {o.envio.cp}
            <br />
            {o.envio.ciudad}, {o.envio.estado}
            {o.envio.referencias ? (
              <>
                <br />
                Referencias: {o.envio.referencias}
              </>
            ) : null}
          </p>
          <p>Tel. {o.cliente.telefono}</p>
          <p className={s.pie}>
            <span className={s.mono}>{o.folio}</span>
            <span>{o.items.reduce((n, i) => n + i.cantidad, 0)} piezas</span>
            <span>{o.paqueteria || envio?.paqueteria || 'Paquetería por definir'}{o.guia ? ` · ${o.guia}` : ''}</span>
          </p>
        </section>
      </main>
    )
  }

  return (
    <main className={s.hoja}>
      <Imprimir />
      <header className={s.cabeza}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/marca/logo-96.webp" alt="" width={56} height={56} />
        <div>
          <h1 className={s.titulo}>Comprobante de compra</h1>
          <p>Sumar Herbal · Zapopan, Jalisco · WhatsApp 33 1616 0675</p>
        </div>
      </header>
      <dl className={s.datos}>
        <div><dt>Folio</dt><dd className={s.mono}>{o.folio}</dd></div>
        <div><dt>Fecha</dt><dd>{fecha.format(o.creadoEn)}</dd></div>
        <div><dt>Estado</dt><dd>{ETIQUETAS_ESTADO[o.estado]}</dd></div>
        <div><dt>Pagado</dt><dd>{o.pagadoEn ? fecha.format(o.pagadoEn) : 'Sin pago'}</dd></div>
        <div><dt>Cliente</dt><dd>{o.cliente.nombre}<br />{o.cliente.email}</dd></div>
        <div><dt>Envío a</dt><dd>{o.envio.ciudad}, {o.envio.estado}</dd></div>
      </dl>
      <table className={s.tabla}>
        <thead>
          <tr><th scope="col">Producto</th><th scope="col" className={s.der}>Cantidad</th><th scope="col" className={s.der}>Precio</th><th scope="col" className={s.der}>Importe</th></tr>
        </thead>
        <tbody>
          {o.items.map((i) => (
            <tr key={i.productoId}>
              <td>{i.nombre}</td>
              <td className={s.num}>{i.cantidad}</td>
              <td className={s.num}>{pesos(i.precioUnitarioCentavos)}</td>
              <td className={s.num}>{pesos(i.precioUnitarioCentavos * i.cantidad)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><th scope="row" colSpan={3}>Subtotal</th><td className={s.num}>{pesos(o.subtotalCentavos)}</td></tr>
          {o.descuentoCentavos > 0 && (
            <tr><th scope="row" colSpan={3}>Descuento {o.cuponCodigo ? `(${o.cuponCodigo})` : ''}</th><td className={s.num}>−{pesos(o.descuentoCentavos)}</td></tr>
          )}
          <tr><th scope="row" colSpan={3}>Envío</th><td className={s.num}>{o.envioCentavos ? pesos(o.envioCentavos) : 'Gratis'}</td></tr>
          <tr className={s.total}><th scope="row" colSpan={3}>Total (IVA incluido)</th><td className={s.num}>{pesos(o.totalCentavos)}</td></tr>
        </tfoot>
      </table>
      <p className={s.nota}>Este comprobante no es una factura. {LEYENDA}</p>
    </main>
  )
}
