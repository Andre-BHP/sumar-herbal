import type { Linea } from '@/comercio/tipos'

export const LINEAS: { nombre: Linea; color: string; fondo: string }[] = [
  { nombre: 'Microdosis', color: 'var(--green)', fondo: 'var(--fondo-microdosis)' },
  { nombre: 'Tinturas', color: 'var(--lav)', fondo: 'var(--fondo-tinturas)' },
  { nombre: 'CBD', color: 'var(--teal)', fondo: 'var(--fondo-cbd)' },
  { nombre: 'Aromaterapia', color: 'var(--teal)', fondo: 'var(--fondo-aromaterapia)' },
  { nombre: 'Cuidado personal', color: 'var(--lav-light)', fondo: 'var(--fondo-cuidado)' },
]

export const datosLinea = (l: string) => LINEAS.find((x) => x.nombre === l) ?? LINEAS[1]

export const LEYENDA =
  'Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.'
export const WHATSAPP = '523316160675'
export const CORREO = 'sumar.natural@gmail.com'
export const INSTAGRAM = 'https://www.instagram.com/sumar.herbal/'
export const SITIO = process.env.NEXT_PUBLIC_URL_SITIO ?? 'http://localhost:3000'

// Intl carga los datos de idioma al crearse (0.14 s con CPU 4x): solo cuando de verdad se escribe un precio o una fecha.
let mxn: Intl.NumberFormat | undefined, dia: Intl.DateTimeFormat | undefined
const MXN = () => (mxn ??= new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 2 }))
export const pesos = (c: number | null | undefined) => (c == null ? '' : MXN().format(c / 100))

export const whatsapp = (texto: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`

const FECHA = () => (dia ??= new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Mexico_City' }))
export const fecha = (iso?: string | null) => (iso ? FECHA().format(new Date(iso)) : '')

export const ESTADOS: Record<string, string> = {
  pendiente: 'Pendiente de pago',
  pagado: 'Pagado',
  preparando: 'Preparando',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
}

export const NEGOCIO = {
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'Store'],
  '@id': `${SITIO}/#negocio`,
  name: 'Sumar Herbal',
  url: SITIO,
  logo: `${SITIO}/img/marca/icono-512.png`,
  image: `${SITIO}/img/marca/icono-512.png`,
  telephone: '+52 33 1616 0675',
  email: CORREO,
  address: { '@type': 'PostalAddress', addressLocality: 'Zapopan', addressRegion: 'Jalisco', addressCountry: 'MX' },
  areaServed: 'MX',
  sameAs: [INSTAGRAM],
  priceRange: '$$',
}
