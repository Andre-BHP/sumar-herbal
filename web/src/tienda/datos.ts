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

// Precio como lo escribe Intl en es-MX ($1,234.5), sin usarlo: crearlo carga los datos de idioma y detenía la página 0.2 s con
// CPU 4x, a medio desplazamiento, porque la bolsa escribe un precio en cuanto arranca React. Lo compara tests/unit/precios.test.ts.
export const pesos = (c: number | null | undefined) => {
  if (c == null) return ''
  const n = Math.round(Math.abs(c)), centavos = String(n % 100).padStart(2, '0').replace(/0+$/, '')
  return (c < 0 && n ? '-$' : '$') + String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (centavos && '.' + centavos)
}
let dia: Intl.DateTimeFormat | undefined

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
