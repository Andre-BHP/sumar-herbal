/**
 * El panel de la demostración (GitHub Pages) sin servidor: pedidos, clientes y movimientos inventados que viven en la
 * memoria de la pestaña. Las lecturas y los cambios se llaman igual que en src/panel y devuelven lo mismo; al recargar
 * todo vuelve a como estaba. Ningún nombre, teléfono ni correo es de una persona real.
 */
import { cambiarEstado, siguientes } from '@/comercio/reglas'
import { LINEAS, type EstadoOrden, type Orden } from '@/comercio/tipos'
import catalogo from '@/demo/catalogo.json'
import type { Rol } from '@/payload/permisos'
import type {
  Articulo, ClienteFila, Cupon, DatosHoy, DetalleCliente, DetallePedido, FichaProducto, FilaPedido, FilaProducto, FiltroProductos, Integrante, Linea,
  Movimiento, PaginaBitacora, PaginaClientes, PaginaPedidos, PaginaProductos, Periodo, ResultadosBusqueda, TarifaEnvio, Vista,
} from '@/panel/tipos'
import { pub } from '@/tienda/ruta'

const H = 3_600_000
const D = 24 * H
/** Las páginas se generan con esta hora; al abrirlas, `alDia` recorre todas las fechas a la hora de quien mira. */
const HECHO = Date.parse(process.env.NEXT_PUBLIC_DEMO_AHORA ?? '2026-12-22T19:37:00Z')
let ahora = HECHO
export const hora = () => new Date(ahora).toISOString()
const en = (t: number) => new Date(ahora + t).toISOString()

let s = 20261225
const azar = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
const de = <T,>(l: readonly T[]) => l[Math.floor(azar() * l.length)]
const entre = (a: number, b: number) => a + Math.floor(azar() * (b - a + 1))

const NOMBRES = ['Rosa', 'María Elena', 'Guadalupe', 'Lucía', 'Carmen', 'Patricia', 'Verónica', 'Teresa', 'Gabriela', 'Leticia', 'Jorge', 'Luis Alberto', 'Ernesto', 'Martín', 'Daniela', 'Sofía', 'Raúl', 'Norma', 'Alma Delia', 'Óscar', 'Irma', 'Hortensia']
const APELLIDOS = ['Díaz', 'Hernández', 'Ramírez', 'Orozco', 'Navarro', 'Gutiérrez', 'Aceves', 'Mendoza', 'Villaseñor', 'Castañeda', 'Lomelí', 'Ibarra', 'Padilla', 'Zepeda', 'Covarrubias', 'Robles', 'Serrano', 'Plascencia']
const LUGARES = [['Zapopan', 'Jalisco', '45100', 'Centro'], ['Guadalajara', 'Jalisco', '44100', 'Americana'], ['Tlaquepaque', 'Jalisco', '45500', 'El Refugio'], ['Tonalá', 'Jalisco', '45400', 'Loma Dorada'], ['Colima', 'Colima', '28000', 'Jardines Vista Hermosa'], ['Mérida', 'Yucatán', '97000', 'García Ginerés'], ['Ciudad de México', 'Ciudad de México', '06700', 'Roma Norte'], ['Monterrey', 'Nuevo León', '64000', 'Mitras Centro'], ['León', 'Guanajuato', '37000', 'Jardines del Moral']] as const
const CALLES = ['Hidalgo', 'Av. Juárez', 'Privada de las Jacarandas', 'Morelos', 'Reforma', 'Río Nilo', 'Circuito de los Naranjos']
const PAQ = ['Estafeta', 'DHL', 'FedEx']
const ABC = [...'ABCDEFGHJKLMNPQRSTUVWXYZ23456789']
const VENDIDOS: EstadoOrden[] = ['pagado', 'preparando', 'enviado', 'entregado']

export const YO = { id: 1, nombre: 'Dueña de muestra', rol: 'admin' as Rol }
/** En la demostración se puede ver el panel como lo ve cada rol. */
export const verComo = (rol: Rol) => {
  YO.rol = rol
  cambio()
}
const POR = ['Dueña de muestra (Administración)', 'Ventas de muestra (Ventas)', 'Almacén de muestra (Almacén)']

type Producto = Omit<FichaProducto, 'falta' | 'version'> & { posicion: number; version: string }
/** Fotos elegidas en la demostración: viven solo en esta pestaña. */
const fotos = new Map<number, string>()
const productos: Producto[] = catalogo.productos.map((p, k) => ({
  id: p.id, nombre: p.nombre, slug: p.slug, linea: p.linea as Linea, presentacion: p.presentacion ?? '', precio: p.precioCentavos / 100, stock: k === 3 ? 0 : k === 11 ? 2 : k === 19 ? 4 : 18 + ((p.id * 7) % 40), minimo: 5, activo: true, enLinea: p.ventaEnLinea,
  foto: pub(`/demo/panel/${p.slug}.webp`), fotoId: p.id, descripcion: p.descripcion ?? '', objetivo: p.objetivo ?? '', modoUso: p.modoUso ?? '', ingredientes: p.ingredientes ?? '', destacado: !!p.destacado, varianteDe: p.varianteDe ?? null, version: '1', posicion: k + 1,
}))
/** Páginas que se dejan listas para lo que se agregue en la demostración. */
export const HUECOS = [901, 902, 903, 904, 905]
const falta = (p: Producto) => [!p.foto && 'la foto', !p.presentacion.trim() && 'la presentación', !p.ingredientes.trim() && 'los ingredientes'].filter(Boolean) as string[]
const deLinea = (a: Producto, b: Producto) => LINEAS.indexOf(a.linea) - LINEAS.indexOf(b.linea) || a.posicion - b.posicion || a.id - b.id
const fila = ({ descripcion: _d, objetivo: _o, modoUso: _m, ingredientes: _i, destacado: _e, varianteDe: _v, version: _r, posicion: _p, ...p }: Producto, todo: Producto): FilaProducto => ({ ...p, falta: falta(todo) })
const enFila = (p: Producto) => fila(p, p)

type Pedido = DetallePedido & { clave: string }
const gente = Array.from({ length: 26 }, (_, i) => {
  const l = de(LUGARES)
  return { nombre: `${NOMBRES[i % NOMBRES.length]} ${de(APELLIDOS)} ${de(APELLIDOS)}`, email: `cliente${i + 1}@ejemplo.mx`, tel: `${l[1] === 'Jalisco' ? '33' : '55'}5550${String(1000 + i * 37).slice(-4)}`, l, calle: `${de(CALLES)} ${entre(12, 2480)}` }
})
const pedidos: Pedido[] = Array.from({ length: 84 }, (_, k): Pedido => {
  const estado: EstadoOrden = k < 1 ? 'pendiente' : k < 8 ? 'pagado' : k < 12 ? 'preparando' : k < 19 ? 'enviado' : k === 30 ? 'cancelado' : k === 41 ? 'reembolsado' : 'entregado'
  const creado = estado === 'pendiente' ? -7 * 60_000 : estado === 'pagado' ? -(0.4 + (k - 1) * 3.4) * H : estado === 'preparando' ? -(25 + (k - 8) * 5) * H : -(44 + (k - 12) * 24 + entre(0, 9)) * H * (k > 40 ? 1.08 : 0.8)
  const g = de(gente)
  const lleva = new Map<number, number>()
  for (let n = azar() < 0.5 ? 1 : entre(2, 4); n > 0; n--) lleva.set(de(productos).id, azar() < 0.72 ? 1 : entre(2, 3))
  const articulos = [...lleva].map(([id, cantidad]) => {
    const p = productos.find((x) => x.id === id)!
    return { id, nombre: p.nombre, cantidad, linea: p.linea, foto: p.foto, precioCentavos: p.precio * 100 }
  })
  const subtotalCentavos = articulos.reduce((a, x) => a + x.precioCentavos * x.cantidad, 0)
  const cupon = azar() < 0.12 ? 'BIENVENIDA' : null
  const descuentoCentavos = cupon ? Math.floor(subtotalCentavos * 0.1) : 0
  const envioCentavos = subtotalCentavos >= 90_000 ? 0 : g.l[1] === 'Jalisco' ? 8000 : 12_000
  const paso = (a: EstadoOrden, t: number, por = POR[k % 3]) => ({ a, por, fecha: en(t), nota: null })
  const historial = [paso('pendiente', creado, 'Tienda')]
  const va = ['pagado', 'preparando', 'enviado', 'entregado'].indexOf(estado)
  if (va >= 0 || estado === 'reembolsado') historial.push(paso('pagado', creado + 4 * 60_000, 'PayPal'))
  if (va >= 1) historial.push(paso('preparando', creado + 5 * H))
  if (va >= 2) historial.push(paso('enviado', creado + 22 * H))
  if (va >= 3) historial.push(paso('entregado', Math.min(creado + 90 * H, -2 * H)))
  if (estado === 'cancelado' || estado === 'reembolsado') historial.push(paso(estado, creado + 26 * H))
  const enviado = va >= 2
  return {
    id: 184 - k, folio: 'SH-' + Array.from({ length: 10 }, () => de(ABC)).join(''), estado, cliente: g.nombre, telefono: g.tel, ciudad: g.l[0], estadoEnvio: g.l[1], totalCentavos: subtotalCentavos - descuentoCentavos + envioCentavos, desde: historial.at(-1)!.a === 'preparando' ? historial[1].fecha : historial.at(-1)!.fecha, creado: en(creado),
    piezas: articulos.reduce((a, x) => a + x.cantidad, 0), articulos, paqueteria: enviado ? de(PAQ) : '', guia: enviado ? String(7_000_000_000 + entre(1, 999_999_999)) : '', email: g.email, calle: g.calle, colonia: g.l[3], cp: g.l[2], referencias: azar() < 0.3 ? 'Portón blanco, tocar el timbre' : '', notas: azar() < 0.15 ? 'Es para regalo, por favor' : '',
    subtotalCentavos, descuentoCentavos, envioCentavos, cupon, historial, pago: va >= 0 ? { proveedor: k % 3 ? 'PayPal' : 'Stripe', referencia: `MUESTRA-${1000 + k}` } : null, clave: g.email,
  }
})
const pagadoEn = (p: Pedido) => Date.parse(p.historial.find((h) => h.a === 'pagado')?.fecha ?? '') || 0

const cupones: Cupon[] = [
  { id: 1, codigo: 'BIENVENIDA', tipo: 'porcentaje', valor: 10, minimo: 0, usosMaximos: null, usosPorCliente: 1, desde: '', hasta: '', usos: 0, activo: true, nota: '', descontadoCentavos: 0 },
  { id: 2, codigo: 'ENVIOGRATIS', tipo: 'envio_gratis', valor: 0, minimo: 500, usosMaximos: 50, usosPorCliente: null, desde: '', hasta: en(12 * D), usos: 14, activo: true, nota: '', descontadoCentavos: 134_000 },
  { id: 3, codigo: 'OTOÑO50', tipo: 'monto', valor: 50, minimo: 400, usosMaximos: null, usosPorCliente: 1, desde: en(-90 * D), hasta: en(-6 * D), usos: 31, activo: true, nota: '', descontadoCentavos: 155_000 },
]
for (const p of pedidos) if (p.cupon) { cupones[0].usos++; cupones[0].descontadoCentavos += p.descuentoCentavos }
let tarifa: TarifaEnvio = { costo: 120, gratisDesde: 900, paqueteria: 'Estafeta', zonas: [{ nombre: 'Zona metropolitana', costo: 80, gratisDesde: 900, estados: ['Jalisco'] }] }
let personas: Integrante[] = [
  { id: 1, nombre: 'Dueña de muestra', email: 'administracion@ejemplo.mx', rol: 'admin', ultima: en(-6 * 60_000), pausada: false },
  { id: 2, nombre: 'Ventas de muestra', email: 'ventas@ejemplo.mx', rol: 'ventas', ultima: en(-3 * H), pausada: false },
  { id: 3, nombre: 'Almacén de muestra', email: 'almacen@ejemplo.mx', rol: 'almacen', ultima: en(-26 * H), pausada: false },
]

type Anota = [quien: number, accion: string, coleccion: string, documento: string | null, resumen: string, cambios: Movimiento['cambios'], fecha: string]
const diario: (Movimiento & { persona: number })[] = []
let serieM = 0
const anotar = (...[quien, accion, coleccion, documento, resumen, cambios, fecha]: Anota) =>
  diario.push({ id: ++serieM, persona: quien, quien: personas.find((p) => p.id === quien)?.nombre ?? 'Alguien', accion, coleccion, documento, resumen, cambios, fecha })
for (const p of [...pedidos].reverse())
  for (const [i, h] of p.historial.entries()) if (i > 1) anotar(POR.indexOf(h.por) + 1, 'cambiar_estado', 'pedidos', String(p.id), `Pedido ${p.folio}: ${p.historial[i - 1].a} → ${h.a}`, { estado: [p.historial[i - 1].a, h.a] }, h.fecha)
anotar(3, 'editar', 'productos', '4', `Editó ${productos[3].nombre}`, { stock: [3, 0] }, en(-9 * H))
anotar(1, 'editar', 'productos', '6', `Editó ${productos[5].nombre}`, { precio: [210, productos[5].precio] }, en(-7 * H))
anotar(1, 'crear', 'cupones', '2', 'Creó cupón ENVIOGRATIS', null, en(-30 * H))
anotar(1, 'iniciar_sesion', 'usuarios', '1', 'Inició sesión', null, en(-6 * 60_000))
anotar(2, 'iniciar_sesion', 'usuarios', '2', 'Inició sesión', null, en(-3 * H))
diario.sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach((m, k) => (m.id = k + 1))
serieM = diario.length

// ---- Avisar a las pantallas -------------------------------------------------------------------------------------
let version = 0
const oyen = new Set<() => void>()
export const suscribe = (f: () => void) => {
  oyen.add(f)
  return () => void oyen.delete(f)
}
export const cual = () => version
const cambio = () => {
  version++
  oyen.forEach((f) => f())
}
/** Recorre las fechas inventadas a la hora real, una sola vez. */
export function alDia() {
  const d = Date.now() - ahora
  if (Math.abs(d) < 60_000) return
  const mueve = (o: unknown): void => {
    if (!o || typeof o !== 'object') return
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
      if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v)) (o as Record<string, unknown>)[k] = new Date(Date.parse(v) + d).toISOString()
      else mueve(v)
    }
  }
  for (const l of [pedidos, cupones, personas, diario]) mueve(l)
  ahora += d
  cambio()
}

// ---- Lecturas ---------------------------------------------------------------------------------------------------
const llano = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const PAGINA = 25
function pagina<T>(l: T[], q: string, pide?: number) {
  const paginas = Math.max(1, Math.ceil(l.length / PAGINA))
  const p = Math.min(Math.max(1, Math.trunc(pide || 1)), paginas)
  return { q, pagina: p, paginas, total: l.length, filas: l.slice((p - 1) * PAGINA, p * PAGINA) }
}
const estan = (...e: EstadoOrden[]) => pedidos.filter((p) => e.includes(p.estado))
const enPedido = ({ email: _e, calle: _c, colonia: _o, cp: _p, referencias: _r, notas: _n, subtotalCentavos: _s, descuentoCentavos: _d, envioCentavos: _v, cupon: _u, historial: _h, pago: _g, clave: _k, ...f }: Pedido): FilaPedido => f
const viejos = (l: Pedido[]) => [...l].sort((a, b) => pagadoEn(a) - pagadoEn(b))
const nuevos = (l: Pedido[]) => [...l].sort((a, b) => b.creado.localeCompare(a.creado))

export const porAtender = () => estan('pagado', 'preparando').length
const cuentas = (): Record<Vista, number> => ({ preparar: estan('pagado').length, enviar: estan('preparando').length, enviados: estan('enviado', 'entregado').length, todos: pedidos.length })

const local = (t: number) => new Date(t - 6 * H)
const diaDe = (t: number) => local(t).toISOString().slice(0, 10)
export function datosHoy(): DatosHoy {
  const v = estan(...VENDIDOS).map((p) => ({ t: pagadoEn(p), c: p.totalCentavos, p }))
  const suma = (l: typeof v) => l.reduce((a, x) => a + x.c, 0)
  const cabe = (a: number, b: number) => v.filter((x) => x.t > a && x.t <= b)
  const periodo = (a: number, b: number, c: number, d: number): Periodo => ({ centavos: suma(cabe(a, b)), pedidos: cabe(a, b).length, anterior: suma(cabe(c, d)) })
  const inicioDia = Date.parse(diaDe(ahora) + 'T06:00:00Z') - 1
  const l = local(ahora)
  const mes = Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), 1) + 6 * H - 1, antes = Date.UTC(l.getUTCFullYear(), l.getUTCMonth() - 1, 1) + 6 * H - 1
  const piezas = new Map<number, number>()
  for (const x of cabe(ahora - 30 * D, ahora)) for (const a of x.p.articulos) piezas.set(a.id, (piezas.get(a.id) ?? 0) + a.cantidad)
  const corto = (p: Producto) => ({ id: p.id, nombre: p.nombre, linea: p.linea, foto: p.foto })
  return {
    porPreparar: { total: estan('pagado').length, filas: viejos(estan('pagado')).slice(0, 6).map(enPedido) },
    porEnviar: { total: estan('preparando').length, filas: viejos(estan('preparando')).slice(0, 6).map(enPedido) },
    hoy: periodo(inicioDia, ahora, inicioDia - D, ahora - D),
    semana: periodo(ahora - 7 * D, ahora, ahora - 14 * D, ahora - 7 * D),
    mes: periodo(mes, ahora, antes, antes + (ahora - mes)),
    dias: Array.from({ length: 91 }, (_, k) => {
      const dia = diaDe(ahora - (90 - k) * D)
      const x = v.filter((o) => diaDe(o.t) === dia)
      return { dia, centavos: suma(x), pedidos: x.length }
    }),
    bajas: productos.filter((p) => p.activo && p.stock <= p.minimo).sort((a, b) => a.stock - b.stock).slice(0, 6).map((p) => ({ ...corto(p), stock: p.stock, minimo: p.minimo })),
    vendidos: [...piezas].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => ({ ...corto(productos.find((p) => p.id === id)!), piezas: n })),
    movimientos: diario.slice(-7).reverse(),
  }
}
export function paginaPedidos(op: { vista?: Vista; q?: string; pagina?: number }): PaginaPedidos {
  const vista = op.vista ?? 'preparar'
  const q = (op.q ?? '').trim()
  const cifras = q.replace(/\D/g, '')
  const l = vista === 'preparar' ? viejos(estan('pagado')) : vista === 'enviar' ? viejos(estan('preparando')) : nuevos(vista === 'enviados' ? estan('enviado', 'entregado') : pedidos)
  const van = q ? l.filter((p) => llano(`${p.folio} ${p.cliente}`).includes(llano(q)) || (cifras.length >= 4 && p.telefono.includes(cifras))) : l
  const r = pagina(van, q, op.pagina)
  return { ...r, vista, cuentas: cuentas(), filas: r.filas.map(enPedido) }
}
export const detallePedido = (id: number): DetallePedido | null => {
  const p = pedidos.find((x) => x.id === id)
  return p ? { ...p } : null
}
export const paqueteriaHabitual = () => tarifa.paqueteria

export function paginaProductos(op: { filtro?: FiltroProductos; q?: string; pagina?: number }): PaginaProductos {
  const filtro = op.filtro ?? 'todos'
  const q = (op.q ?? '').trim()
  const poco = (p: Producto) => p.activo && p.stock <= p.minimo
  const en = (f: FiltroProductos) => productos.filter((p) => (f === 'todos' ? true : f === 'poco' ? poco(p) : f === 'incompletos' ? falta(p).length > 0 : p.linea === f))
  const r = pagina(en(filtro).filter((p) => !q || llano(`${p.nombre} ${p.presentacion}`).includes(llano(q))).sort(deLinea), q, op.pagina)
  return { ...r, filtro, cuentas: Object.fromEntries((['todos', 'poco', 'incompletos', ...LINEAS] as FiltroProductos[]).map((f) => [f, en(f).length])) as Record<FiltroProductos, number>, filas: r.filas.map(enFila) }
}
export const fichaProducto = (id: number): FichaProducto | null => {
  const p = productos.find((x) => x.id === id)
  return p ? { ...p, falta: falta(p) } : null
}
export const principales = () => productos.filter((p) => !p.varianteDe).map((p) => ({ id: p.id, nombre: p.nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
export const vitrina = (linea: string) => productos.filter((p) => p.linea === linea).sort(deLinea).map(enFila)

function clientes(): (ClienteFila & { email: string })[] {
  return gente.flatMap((g) => {
    const l = nuevos(pedidos.filter((p) => p.clave === g.email))
    if (!l.length) return []
    const v = l.filter((p) => VENDIDOS.includes(p.estado))
    return [{ clave: `p${Math.min(...l.map((p) => p.id))}`, nombre: g.nombre, telefono: g.tel, lugar: `${g.l[0]}, ${g.l[1]}`, pedidos: v.length, totalCentavos: v.reduce((a, p) => a + p.totalCentavos, 0), ultimo: l[0].creado, cuenta: false, email: g.email }]
  })
}
export function paginaClientes(op: { q?: string; pagina?: number; orden?: 'recientes' | 'compran' }): PaginaClientes {
  const orden = op.orden ?? 'recientes'
  const q = (op.q ?? '').trim()
  const cifras = q.replace(/\D/g, '')
  const l = clientes().filter((c) => !q || llano(`${c.nombre} ${c.email}`).includes(llano(q)) || (cifras.length >= 4 && c.telefono.includes(cifras)))
  return { ...pagina(l.sort((a, b) => (orden === 'compran' ? b.totalCentavos - a.totalCentavos : b.ultimo.localeCompare(a.ultimo))), q, op.pagina), orden }
}
export function detalleCliente(clave: string): DetalleCliente | null {
  const c = clientes().find((x) => x.clave === clave)
  if (!c) return null
  const l = nuevos(pedidos.filter((p) => p.clave === c.email))
  const lleva = new Map<number, Articulo>()
  for (const p of l) if (VENDIDOS.includes(p.estado)) for (const a of p.articulos) lleva.set(a.id, { ...a, cantidad: (lleva.get(a.id)?.cantidad ?? 0) + a.cantidad })
  return {
    ...c, desde: l.at(-1)!.creado, compras: l.map((p) => ({ id: p.id, folio: p.folio, estado: p.estado, totalCentavos: p.totalCentavos, creado: p.creado, articulos: p.articulos })),
    lleva: [...lleva.values()].sort((a, b) => b.cantidad - a.cantidad).slice(0, 5).map((a) => ({ id: a.id, nombre: a.nombre, linea: a.linea, foto: a.foto, piezas: a.cantidad })),
  }
}
export const listaCupones = (): Cupon[] => [...cupones].sort((a, b) => Number(b.activo) - Number(a.activo) || b.id - a.id)
export const tarifas = () => tarifa
export const equipo = (): Integrante[] => personas.filter((p) => p.rol !== 'cliente')
export function bitacora(op: { quien?: number | null; de?: string | null; pagina?: number }): PaginaBitacora {
  const l = diario.filter((m) => (!op.quien || m.persona === op.quien) && (!op.de || m.coleccion === op.de)).reverse()
  return { ...pagina<Movimiento>(l, '', op.pagina), quien: op.quien ?? null, de: op.de ?? null, personas: equipo().map((p) => ({ id: p.id, nombre: p.nombre })) }
}
function buscar(q: string): ResultadosBusqueda {
  if (q.length < 2) return { pedidos: [], productos: [], clientes: [] }
  return {
    pedidos: paginaPedidos({ vista: 'todos', q }).filas.slice(0, 5).map((p) => ({ id: p.id, folio: p.folio, cliente: p.cliente, estado: p.estado })),
    productos: productos.filter((p) => llano(p.nombre).includes(llano(q))).slice(0, 5).map((p) => ({ id: p.id, nombre: p.nombre, linea: p.linea, foto: p.foto, stock: p.stock })),
    clientes: paginaClientes({ q }).filas.slice(0, 5).map((c) => ({ clave: c.clave, nombre: c.nombre, pedidos: c.pedidos })),
  }
}

// ---- Cambios ----------------------------------------------------------------------------------------------------
export class Rechazo extends Error {
  constructor(message: string, readonly estado = 400) {
    super(message)
  }
}
const ya = () => {
  ahora = Math.max(ahora, Date.now())
  return hora()
}
const cambios = (a: Record<string, any>, b: Record<string, any>) => Object.fromEntries(Object.keys(b).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k])).map((k) => [k, [a[k], b[k]] as [unknown, unknown]]))
let serieFoto = 5000
export function ponFoto(url: string) {
  fotos.set(++serieFoto, url)
  return { id: serieFoto, foto: url }
}

type Recibe = Record<string, any>
const RUTAS: Record<string, (d: Recibe) => unknown> = {
  'buscar': (d) => buscar(String(d.q).trim()),
  'pedidos/lista': (d) => paginaPedidos(d),
  'productos/lista': (d) => paginaProductos(d),
  'clientes/lista': (d) => paginaClientes(d),
  'pedidos/estado'(d) {
    const r = { hechos: [] as number[], movidos: [] as { id: number; folio: string; estado: EstadoOrden }[] }
    for (const c of d.cambios as { id: number; de: EstadoOrden }[]) {
      const p = pedidos.find((x) => x.id === c.id)
      if (!p) continue
      if (p.estado !== c.de || !siguientes(p.estado).includes(d.a)) {
        r.movidos.push({ id: p.id, folio: p.folio, estado: p.estado })
        continue
      }
      const t = ya()
      cambiarEstado(p as unknown as Orden, d.a, POR[0], new Date(t), d.nota || null)
      p.historial = p.historial.map(({ a, por, fecha, nota }) => ({ a, por, fecha: new Date(fecha).toISOString(), nota }))
      if (d.a === 'enviado') Object.assign(p, { paqueteria: d.paqueteria ?? '', guia: d.guia ?? '' })
      if (d.a !== 'preparando') p.desde = t
      anotar(YO.id, 'cambiar_estado', 'pedidos', String(p.id), `Pedido ${p.folio}: ${c.de} → ${d.a}`, { estado: [c.de, d.a] }, t)
      r.hechos.push(p.id)
    }
    cambio()
    return r
  },
  'productos/campo'(d) {
    const p = productos.find((x) => x.id === d.id)! as Producto & Record<string, any>
    if (p[d.campo] !== d.de) return { valor: p[d.campo], cambio: false }
    anotar(YO.id, 'editar', 'productos', String(p.id), `Editó ${p.nombre}`, { [d.campo]: [d.de, d.a] }, ya())
    Object.assign(p, { [d.campo]: d.a, version: hora() })
    cambio()
    return { valor: d.a, cambio: true }
  },
  'productos/guardar'(d) {
    const { foto, stockMinimo, ventaEnLinea, ...r } = d.datos as Recibe
    const pone: Recibe = { ...r }
    if (stockMinimo !== undefined) pone.minimo = stockMinimo
    if (ventaEnLinea !== undefined) pone.enLinea = ventaEnLinea
    if (foto !== undefined) Object.assign(pone, { fotoId: foto, foto: fotos.get(foto) ?? productos.find((p) => p.fotoId === foto)?.foto ?? null })
    let p = productos.find((x) => x.id === d.id)
    if (!p) {
      const id = HUECOS.find((h) => !productos.some((x) => x.id === h))
      if (!id) throw new Rechazo('En la demostración caben cinco productos nuevos. Recarga la página para empezar otra vez.')
      p = { id, nombre: '', slug: '', linea: LINEAS[0], presentacion: '', precio: 0, stock: 0, minimo: 5, activo: true, enLinea: true, foto: null, fotoId: null, descripcion: '', objetivo: '', modoUso: '', ingredientes: '', destacado: false, varianteDe: null, version: '', posicion: 100 + id }
      productos.push(p)
      anotar(YO.id, 'crear', 'productos', String(id), `Creó ${pone.nombre}`, null, ya())
    } else {
      const c = cambios(p, pone)
      if (Object.keys(c).length) anotar(YO.id, 'editar', 'productos', String(p.id), `Editó ${pone.nombre ?? p.nombre}`, c, ya())
    }
    Object.assign(p, pone, { version: ya() })
    cambio()
    return { id: p.id, version: p.version }
  },
  'productos/orden'(d) {
    for (const [k, id] of (d.ids as number[]).entries()) productos.find((p) => p.id === id)!.posicion = k + 1
    anotar(YO.id, 'editar', 'productos', null, `Editó la vitrina de ${d.linea}`, null, ya())
    cambio()
    return { movidos: d.ids.length }
  },
  'cupones'(d) {
    const c = d.datos as Recibe
    if (cupones.some((x) => x.codigo === c.codigo && x.id !== d.id)) throw new Rechazo(`Ya hay un cupón ${c.codigo}. Usa otro código.`, 409)
    const datos = { ...c, desde: c.desde ?? '', hasta: c.hasta ?? '' } as Partial<Cupon>
    const v = cupones.find((x) => x.id === d.id)
    if (v) {
      anotar(YO.id, 'editar', 'cupones', String(v.id), `Editó cupón ${v.codigo}`, cambios(v, datos), ya())
      Object.assign(v, datos)
    } else {
      cupones.push({ usos: 0, nota: '', descontadoCentavos: 0, ...datos, id: cupones.length + 1 } as Cupon)
      anotar(YO.id, 'crear', 'cupones', String(cupones.length), `Creó cupón ${c.codigo}`, null, ya())
    }
    cambio()
    return { id: v?.id ?? cupones.length }
  },
  'envios'(d) {
    anotar(YO.id, 'editar', 'envío', null, 'Editó envío', cambios(tarifa, d), ya())
    tarifa = d as TarifaEnvio
    cambio()
    return { bien: true }
  },
  'equipo'(d) {
    if (d.id === null) {
      if (personas.some((p) => p.email === d.email)) throw new Rechazo('Ese correo ya tiene cuenta en la tienda. Usa otro.', 409)
      personas = [...personas, { id: personas.length + 1, nombre: d.nombre, email: d.email, rol: d.rol, ultima: '', pausada: false }]
      anotar(YO.id, 'crear', 'usuarios', String(personas.length), `Creó ${d.nombre}`, null, ya())
    } else {
      const p = personas.find((x) => x.id === d.id)!
      anotar(YO.id, 'editar', 'usuarios', String(p.id), `Editó ${p.nombre}`, cambios(p, { nombre: d.nombre, rol: d.rol }), ya())
      personas = personas.map((x) => (x.id === d.id ? { ...x, nombre: d.nombre, rol: d.rol } : x))
    }
    cambio()
    return { id: d.id ?? personas.length }
  },
}
export function atiende(ruta: string, datos: unknown): unknown {
  const f = RUTAS[ruta.replace(/^\/api\/panel\//, '')]
  if (!f) throw new Rechazo('Esto no está en la demostración.', 404)
  return structuredClone(f(datos as Recibe))
}
/** Todas las direcciones del panel, para generarlas al compilar. */
export const rutasDemo = (): string[][] => [
  [], ['pedidos'], ['productos'], ['productos', 'nuevo'], ['fotos'], ['clientes'], ['cupones'], ['envios'], ['equipo'], ['bitacora'],
  ...pedidos.flatMap((p) => [['pedidos', String(p.id)], ['pedido', String(p.id)]]), ...productos.map((p) => ['productos', String(p.id)]), ...HUECOS.map((h) => ['productos', String(h)]), ...clientes().map((c) => ['clientes', c.clave]),
]
