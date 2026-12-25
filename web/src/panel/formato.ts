/** Textos y cifras del panel. Puro: se usa igual en el servidor, en el navegador y en las pruebas. */
import type { EstadoOrden } from '../comercio/tipos'
import type { DetallePedido, Movimiento } from './tipos'

const ZONA = 'America/Mexico_City'
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
export const numero = (n: number) => miles(Math.round(n))

/** «$1,250» si es cerrado, «$1,250.50» si trae centavos; con `exacto` siempre lleva centavos. */
export function pesos(centavos: number, exacto = false): string {
  const c = Math.abs(Math.round(centavos))
  const resto = c % 100
  return `${centavos < 0 ? '−' : ''}$${miles(Math.floor(c / 100))}${exacto || resto ? '.' + String(resto).padStart(2, '0') : ''}`
}

const PARTES = new Intl.DateTimeFormat('en-US', { timeZone: ZONA, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
function partes(d: Date) {
  const p = Object.fromEntries(PARTES.formatToParts(d).map((x) => [x.type, Number(x.value)]))
  return { a: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute, semana: new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay() }
}

const hora = (h: number, m: number) => `${h % 12 || 12}:${String(m).padStart(2, '0')}\u00a0${h < 12 ? 'a.\u00a0m.' : 'p.\u00a0m.'}`

/** «22 dic 2026, 1:37 p. m.» */
export function fecha(iso: string | Date): string {
  const p = partes(new Date(iso))
  return `${p.d} ${MESES[p.m - 1]} ${p.a}, ${hora(p.h, p.min)}`
}

/** «viernes 25 de diciembre» */
export function diaLargo(iso: string | Date): string {
  const p = partes(new Date(iso))
  const largo = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  return `${DIAS[p.semana]} ${p.d} de ${largo[p.m - 1]}`
}

/** «jue 18 dic» de un día AAAA-MM-DD, sin mover la zona. */
export function diaCorto(dia: string, conSemana = true): string {
  const [a, m, d] = dia.split('-').map(Number)
  const s = DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()]
  return `${conSemana ? s.slice(0, 3) + ' ' : ''}${d} ${MESES[m - 1]}`
}

/** «hace 2 horas», «ayer», «hace 3 días»; después de una semana, la fecha. */
export function hace(iso: string | Date, ahora: string | Date): string {
  const d = new Date(iso)
  const n = new Date(ahora)
  const min = Math.floor((n.getTime() - d.getTime()) / 60_000)
  if (min < 1) return 'hace un momento'
  if (min < 60) return min === 1 ? 'hace 1 minuto' : `hace ${min} minutos`
  const h = Math.floor(min / 60)
  const p = partes(d)
  const q = partes(n)
  const dias = Math.round((Date.UTC(q.a, q.m - 1, q.d) - Date.UTC(p.a, p.m - 1, p.d)) / 86_400_000)
  if (dias === 0 || h < 6) return h === 1 ? 'hace 1 hora' : `hace ${h} horas`
  if (dias === 1) return 'ayer'
  if (dias < 7) return `hace ${dias} días`
  return `${p.d} ${MESES[p.m - 1]}${p.a === q.a ? '' : ' ' + p.a}`
}

/** Más de un día esperando: se marca. */
export const tarde = (iso: string, ahora: string) => new Date(ahora).getTime() - new Date(iso).getTime() > 86_400_000

export const DIA_PASADO = (ahora: string | Date) => `el ${DIAS[partes(new Date(ahora)).semana]} pasado a esta hora`

/** La comparación en palabras: «12 % más que el viernes pasado a esta hora». */
export function compara(actual: number, anterior: number, que: string): string {
  if (!anterior) return actual ? `Sin ventas ${que}` : `Igual que ${que}`
  const c = Math.round(((actual - anterior) / anterior) * 100)
  if (!c) return `Igual que ${que}`
  // Con más del doble el porcentaje deja de decir algo.
  if (c >= 100) return `${String(Math.round((actual / anterior) * 10) / 10)} veces lo de ${que}`
  return `${Math.abs(c)} % ${c > 0 ? 'más' : 'menos'} que ${que}`
}

/** Estado en palabras de quien atiende: qué sigue, no cómo se llama en la base. */
export const ESTADO: Record<EstadoOrden, string> = {
  pendiente: 'Sin pagar',
  pagado: 'Por preparar',
  preparando: 'Por enviar',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
}

/** Lo que pasó, para la línea de tiempo y la bitácora. */
export const PASO: Record<EstadoOrden, string> = {
  pendiente: 'Se hizo el pedido',
  pagado: 'Se pagó',
  preparando: 'Se empezó a preparar',
  enviado: 'Se envió',
  entregado: 'Se entregó',
  cancelado: 'Se canceló',
  reembolsado: 'Se reembolsó',
}

/** El mismo aviso exista o no el correo. */
export const NO_ENTRA = 'El correo o la contraseña no coinciden. Después de 5 intentos el acceso se pausa 15 minutos.'

/** Título de Hoy: contesta qué hay que atender. */
export function titular(preparar: number, enviar: number): string {
  const p = (n: number) => `${numero(n)} ${n === 1 ? 'pedido' : 'pedidos'}`
  if (preparar && enviar) return `Tienes ${p(preparar)} por preparar y ${numero(enviar)} por enviar`
  if (preparar) return `Tienes ${p(preparar)} por preparar`
  if (enviar) return `Tienes ${p(enviar)} por enviar`
  return 'Todo está al día'
}

export const diez = (t: string) => t.replace(/\D/g, '').replace(/^0+/, '').replace(/^52(1)?(?=\d{10}$)/, '').slice(-10)
/** «33 1616 0675» o «664 123 4567»: dos cifras de lada solo en Guadalajara, Monterrey y Ciudad de México. */
export function telefono(t: string): string {
  const n = diez(t)
  if (n.length !== 10) return t
  return /^(33|55|56|81)/.test(n) ? `${n.slice(0, 2)} ${n.slice(2, 6)} ${n.slice(6)}` : `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`
}
export const enlaceTel = (t: string) => `tel:+52${diez(t)}`
export const enlaceWhats = (t: string, nombre: string, folio: string) =>
  `https://wa.me/52${diez(t)}?text=${encodeURIComponent(`Hola ${nombre.split(' ')[0]}, te escribo de Sumar Herbal por tu pedido ${folio}.`)}`

export const direccion = (d: Pick<DetallePedido, 'cliente' | 'calle' | 'colonia' | 'cp' | 'ciudad' | 'estadoEnvio' | 'referencias' | 'telefono'>) =>
  [d.cliente, d.calle, `Col. ${d.colonia}, C.P. ${d.cp}`, `${d.ciudad}, ${d.estadoEnvio}`, d.referencias && `Referencias: ${d.referencias}`, `Tel. ${telefono(d.telefono)}`].filter(Boolean).join('\n')

export const resumenArticulos = (a: { nombre: string; cantidad: number }[], max = 2) => {
  const t = a.slice(0, max).map((x) => `${x.cantidad} ${x.nombre}`).join(', ')
  const faltan = a.length - max
  return faltan > 0 ? `${t} y ${faltan} más` : t
}

const CAMPOS: Record<string, string> = {
  precio: 'el precio', stock: 'las existencias', foto: 'la foto', nombre: 'el nombre', descripcion: 'la descripción', presentacion: 'la presentación',
  ingredientes: 'los ingredientes', modoUso: 'el modo de uso', activo: 'si se ve en la tienda', ventaEnLinea: 'si se paga en línea', paqueteria: 'la paquetería', guia: 'la guía',
  stockMinimo: 'el aviso de existencias', objetivo: 'el objetivo', linea: 'la línea', rol: 'el rol', usos: 'los usos', costo: 'la tarifa', gratisDesde: 'el envío gratis', zonas: 'las zonas',
}
const y = (l: string[]) => (l.length < 2 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`)

/** Un renglón de la bitácora como frase, sin el nombre de quien lo hizo: «pasó el pedido SH-… a Enviado». */
export function frase(m: Pick<Movimiento, 'accion' | 'coleccion' | 'resumen' | 'cambios'>): string {
  const cosa = m.resumen.replace(/^(Creó|Editó|Borró|Exportó|Inició sesión)\s*/, '').replace(/: \w+ → \w+$/, '')
  const de = m.coleccion === 'pedidos' ? `del ${cosa}` : m.coleccion === 'envío' ? 'de los envíos' : `de ${cosa}`
  if (m.accion === 'cambiar_estado') {
    const a = m.cambios?.estado?.[1] as EstadoOrden | undefined
    return `pasó el ${cosa} a ${a ? ESTADO[a] : 'otro estado'}`
  }
  if (m.accion === 'iniciar_sesion') return 'entró al panel'
  if (m.accion === 'exportar') return `descargó ${cosa ? `los ${cosa}` : 'un Excel'}`
  if (m.accion === 'crear') return `agregó ${m.coleccion === 'cupones' ? 'el ' : ''}${cosa}`
  if (m.accion === 'borrar') return `borró ${cosa}`
  const c = Object.keys(m.cambios ?? {}).map((k) => CAMPOS[k]).filter(Boolean)
  if (!c.length) return `cambió ${cosa}`
  return `cambió ${c.length > 3 ? `${c.length} datos` : y(c)} ${de}`
}
