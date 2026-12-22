/* eslint-disable react/jsx-key -- asunto, título y cuerpo de cada correo: son ternas, no listas */
/** Correos con Resend y React Email. Sin RESEND_API_KEY solo se registran en consola. */
import { Body, Container, Head, Heading, Html, Link, Preview, Section, Text } from '@react-email/components'
import { render } from '@react-email/components'
import { Resend } from 'resend'
import type { ReactElement } from 'react'
import type { Notificador } from '../comercio/puertos'
import type { Orden } from '../comercio/tipos'
import { config } from './config'

const LEYENDA = 'Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.'
const pesos = (c: number) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(c / 100)

function Plantilla({ titulo, vista, children }: { titulo: string; vista: string; children: React.ReactNode }) {
  return (
    <Html lang="es">
      <Head />
      <Preview>{vista}</Preview>
      <Body style={{ backgroundColor: '#faf7ff', fontFamily: 'Arial, sans-serif', color: '#1a1428' }}>
        <Container style={{ maxWidth: 560, padding: 24 }}>
          <Heading style={{ fontSize: 22, color: '#5a40a0' }}>{titulo}</Heading>
          {children}
          <Text style={{ fontSize: 12, color: '#5c5470', marginTop: 32 }}>Sumar Herbal · Zapopan, Jalisco · WhatsApp 33 1616 0675</Text>
          <Text style={{ fontSize: 11, color: '#5c5470' }}>{LEYENDA}</Text>
        </Container>
      </Body>
    </Html>
  )
}

function Tabla({ o }: { o: Orden }) {
  return (
    <Section>
      {o.items.map((i) => (
        <Text key={i.productoId} style={{ margin: '4px 0' }}>
          {i.cantidad} × {i.nombre}: {pesos(i.precioUnitarioCentavos * i.cantidad)}
        </Text>
      ))}
      {o.descuentoCentavos > 0 && <Text style={{ margin: '4px 0' }}>Descuento ({o.cuponCodigo}): -{pesos(o.descuentoCentavos)}</Text>}
      <Text style={{ margin: '4px 0' }}>Envío: {o.envioCentavos ? pesos(o.envioCentavos) : 'gratis'}</Text>
      <Text style={{ margin: '8px 0', fontWeight: 700 }}>Total: {pesos(o.totalCentavos)}</Text>
    </Section>
  )
}

export class NotificadorResend implements Notificador {
  readonly enviados: { para: string; asunto: string }[] = []
  private resend: Resend | null

  constructor(private llave: string, private remitente: string, private correoTienda: string, private urlSitio: string) {
    this.resend = llave ? new Resend(llave) : null
  }

  private async enviar(para: string, asunto: string, cuerpo: ReactElement): Promise<void> {
    this.enviados.push({ para, asunto })
    if (!this.resend || !para) {
      // En desarrollo el correo se escribe en consola en lugar de enviarse.
      console.info(`[Correo] (sin enviar, falta RESEND_API_KEY) Para: ${para || '(correo de la tienda vacío)'} | Asunto: ${asunto}`)
      return
    }
    try {
      const html = await render(cuerpo)
      const { error } = await this.resend.emails.send({ from: this.remitente, to: para, subject: asunto, html })
      if (error) console.error(`[Correo] No se envió "${asunto}": ${error.message}`)
    } catch (e) {
      console.error(`[Correo] No se envió "${asunto}": ${(e as Error).message}`)
    }
  }

  private enlace(o: Orden) {
    return `${this.urlSitio}/pedido/${o.folio}`
  }

  async pagoConfirmado(o: Orden) {
    await this.enviar(
      o.cliente.email,
      `Recibimos tu pedido ${o.folio}`,
      <Plantilla titulo="Gracias por tu compra" vista={`Pedido ${o.folio} pagado`}>
        <Text>Hola {o.cliente.nombre}, recibimos tu pedido <b>{o.folio}</b> y tu pago. Te avisaremos cuando salga a paquetería.</Text>
        <Tabla o={o} />
        <Link href={this.enlace(o)} style={{ color: '#5a40a0' }}>Ver el estado de tu pedido</Link>
      </Plantilla>,
    )
    await this.avisoTienda(`Pedido pagado ${o.folio}`, `${o.cliente.nombre} pagó ${pesos(o.totalCentavos)}.`)
  }

  /** Un correo por cada cambio de estado que le importa a quien compró. */
  async estadoCambiado(o: Orden) {
    const enlace = <Link href={this.enlace(o)} style={{ color: '#5a40a0' }}>Ver el estado de tu pedido</Link>
    const hola = `Hola ${o.cliente.nombre},`
    const correos: Partial<Record<Orden['estado'], [string, string, ReactElement]>> = {
      preparando: [
        `Estamos preparando tu pedido ${o.folio}`,
        'Estamos preparando tu pedido',
        <Text>{hola} ya estamos empacando tu pedido <b>{o.folio}</b>. Te avisamos en cuanto salga a paquetería.</Text>,
      ],
      enviado: [
        `Tu pedido ${o.folio} va en camino`,
        'Tu pedido va en camino',
        <>
          <Text>{hola} tu pedido <b>{o.folio}</b> ya va en camino.</Text>
          <Text>Paquetería: <b>{o.paqueteria}</b><br />Número de guía: <b>{o.guia}</b></Text>
        </>,
      ],
      entregado: [
        `Tu pedido ${o.folio} fue entregado`,
        'Pedido entregado',
        <Text>{hola} la paquetería reporta tu pedido <b>{o.folio}</b> como entregado. Si algo no llegó bien, escríbenos por WhatsApp.</Text>,
      ],
      cancelado: [
        `Tu pedido ${o.folio} se canceló`,
        'Pedido cancelado',
        <Text>{hola} tu pedido <b>{o.folio}</b> se canceló y no se hizo ningún cobro. Si fue un error, puedes volver a pedir desde la tienda.</Text>,
      ],
      reembolsado: [
        `Reembolsamos tu pedido ${o.folio}`,
        'Reembolso hecho',
        <>
          <Text>{hola} devolvimos {pesos(o.totalCentavos)} del pedido <b>{o.folio}</b> al mismo medio de pago.</Text>
          <Text>El banco puede tardar de 5 a 10 días hábiles en mostrarlo.</Text>
        </>,
      ],
    }
    const c = correos[o.estado]
    if (!c) return
    const [asunto, titulo, cuerpo] = c
    await this.enviar(
      o.cliente.email,
      asunto,
      <Plantilla titulo={titulo} vista={asunto}>
        {cuerpo}
        {(o.estado === 'cancelado' || o.estado === 'reembolsado') ? null : <Tabla o={o} />}
        {enlace}
      </Plantilla>,
    )
  }

  async avisoTienda(asunto: string, texto: string) {
    await this.enviar(this.correoTienda, `[Tienda] ${asunto}`, <Plantilla titulo={asunto} vista={texto}><Text>{texto}</Text></Plantilla>)
  }
}

let unico: NotificadorResend | null = null
export function notificador(): NotificadorResend {
  if (!unico) {
    const c = config()
    unico = new NotificadorResend(c.resendLlave, c.correoRemitente, c.correoTienda, c.urlSitio)
  }
  return unico
}
