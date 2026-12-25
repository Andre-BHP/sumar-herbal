/**
 * Llena una base aparte con pedidos, clientes y movimientos inventados, para ver y medir el panel.
 * Se niega a correr en una base que no se llame «panel…», para no tocar la de desarrollo.
 * Uso: DATABASE_URL=…/panel_carga payload run scripts/base-panel.ts   (PEDIDOS=5000 PRODUCTOS=500 CLIENTES=2000)
 * Antes: npm run cargar y npm run admin:prueba con la misma DATABASE_URL.
 */
import config from '@payload-config'
import { sql } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

if (process.env.APP_ENTORNO === 'produccion' || !/\/panel\w*(\?|$)/.test(process.env.DATABASE_URL ?? '')) throw new Error('Solo en una base que se llame panel…')
const num = (k: string, d: number) => Number(process.env[k] ?? d)
const PEDIDOS = num('PEDIDOS', 320), PRODUCTOS = num('PRODUCTOS', 0), CLIENTES = num('CLIENTES', 140), ESPERAN = num('ESPERAN', 9), LISTOS = num('LISTOS', 4)

const payload = await getPayload({ config })
const db = (payload.db as any).drizzle
const q = async (t: string) => ((r) => (r.rows ?? r) as any[])(await db.execute(sql.raw(t)))

// Siempre los mismos datos: el azar tiene semilla.
let s = 20261225
const azar = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
const de = <T,>(l: readonly T[]) => l[Math.floor(azar() * l.length)]
const entre = (a: number, b: number) => a + Math.floor(azar() * (b - a + 1))
const t = (v: unknown) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replaceAll("'", "''")}'`)

const NOMBRES = ['Rosa', 'María Elena', 'Guadalupe', 'Lucía', 'Carmen', 'Patricia', 'Verónica', 'Alejandra', 'Teresa', 'Gabriela', 'Leticia', 'Silvia', 'Jorge', 'Luis Alberto', 'Ernesto', 'Ricardo', 'Martín', 'Daniela', 'Fernanda', 'Sofía', 'Raúl', 'Beatriz', 'Norma', 'Yolanda', 'Alma Delia', 'Óscar', 'Mónica', 'Irma', 'Claudia', 'Hortensia']
const APELLIDOS = ['Díaz', 'Hernández', 'Ramírez', 'Orozco', 'Navarro', 'Gutiérrez', 'Aceves', 'Mendoza', 'Villaseñor', 'Castañeda', 'Lomelí', 'Ibarra', 'Padilla', 'Zepeda', 'Covarrubias', 'Robles', 'Serrano', 'Plascencia', 'Cárdenas', 'Núñez', 'Arriaga', 'Bañuelos', 'Montes de Oca', 'Tovar']
const LUGARES = [['Zapopan', 'Jalisco', '45100', 'Centro'], ['Guadalajara', 'Jalisco', '44100', 'Americana'], ['Tlaquepaque', 'Jalisco', '45500', 'El Refugio'], ['Tonalá', 'Jalisco', '45400', 'Loma Dorada'], ['Zapopan', 'Jalisco', '45019', 'La Estancia'], ['Colima', 'Colima', '28000', 'Jardines Vista Hermosa'], ['Mérida', 'Yucatán', '97000', 'García Ginerés'], ['Ciudad de México', 'Ciudad de México', '06700', 'Roma Norte'], ['Monterrey', 'Nuevo León', '64000', 'Mitras Centro'], ['Tijuana', 'Baja California', '22000', 'Zona Río'], ['León', 'Guanajuato', '37000', 'Jardines del Moral'], ['San Cristóbal de las Casas', 'Chiapas', '29200', 'Barrio de Mexicanos']] as const
const CALLES = ['Hidalgo', 'Av. Juárez', 'Privada de las Jacarandas', 'Morelos', 'Prolongación Laureles', 'Reforma', 'Río Nilo', 'Av. Patria', 'Circuito de los Naranjos']
const PAQ = ['Estafeta', 'DHL', 'FedEx', 'Paquetexpress']
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const folio = () => 'SH-' + Array.from({ length: 10 }, () => de([...ABC])).join('')

await q('DELETE FROM pagos; DELETE FROM bitacora; DELETE FROM pedidos; DELETE FROM usuarios WHERE rol = \'cliente\'; DELETE FROM productos WHERE slug LIKE \'%-lote-%\'')
if (PRODUCTOS) {
  const base = await q('SELECT COUNT(*) AS n FROM productos')
  const faltan = PRODUCTOS - Number(base[0].n)
  if (faltan > 0)
    await q(`INSERT INTO productos (nombre, slug, linea, precio, stock, stock_minimo, activo, venta_en_linea, posicion, foto_id)
      SELECT p.nombre || ' lote ' || g, p.slug || '-lote-' || g, p.linea, p.precio, 40, 5, true, true, 1000 + g, p.foto_id FROM generate_series(1, ${faltan}) g JOIN LATERAL (SELECT * FROM productos WHERE slug NOT LIKE '%-lote-%' ORDER BY id OFFSET g % ${Number(base[0].n)} LIMIT 1) p ON true`)
}
// Existencias normales, con unas cuantas por acabarse.
await q('UPDATE productos SET stock = 18 + (id * 7) % 40, stock_minimo = 5')
const prods = await q('SELECT id, nombre, precio, foto_id FROM productos WHERE activo ORDER BY id')
for (const [i, n] of [[3, 0], [11, 2], [19, 4]] as const) if (prods[i]) await q(`UPDATE productos SET stock = ${n} WHERE id = ${prods[i].id}`)
const conFoto = prods.filter((p) => p.foto_id)
const preferidos = conFoto.slice(0, 12)

const gente = Array.from({ length: CLIENTES }, (_, i) => {
  const nombre = `${de(NOMBRES)} ${de(APELLIDOS)}${azar() < 0.5 ? ' ' + de(APELLIDOS) : ''}`
  const l = de(LUGARES)
  return { nombre, email: `cliente${i + 1}@ejemplo.mx`, tel: `${l[1] === 'Jalisco' ? '33' : '55'}5550${String(1000 + ((i * 37) % 9000)).slice(-4)}`, l, calle: `${de(CALLES)} ${entre(12, 2480)}` }
})
for (let i = 0; i < gente.length; i += 500)
  await q(`INSERT INTO usuarios (nombre, email, telefono, rol) VALUES ${gente.slice(i, i + 500).map((g) => `(${t(g.nombre)}, ${t(g.email)}, ${t(g.tel)}, 'cliente')`).join(',')}`)

const personal = await q(`SELECT id, nombre, rol FROM usuarios WHERE rol <> 'cliente' ORDER BY id`)
const POR = (k: number) => { const p = personal[k % personal.length]; return `${p.nombre} (${({ admin: 'Administración', ventas: 'Ventas', almacen: 'Almacén' } as any)[p.rol]})` }
const H = 3_600_000, ya = Date.now()
const f = (n: number | null) => (n == null ? null : new Date(n).toISOString())

const ped: string[] = [], items: string[] = [], hist: string[] = [], pagos: string[] = []
const primero = Number((await q(`SELECT nextval('pedidos_id_seq') AS n`))[0].n) + 1
const DIAS = PEDIDOS > 1000 ? 420 : 118
for (let k = 0; k < PEDIDOS; k++) {
  const id = primero + k
  // Del más nuevo al más viejo: primero lo que espera, luego lo enviado y lo entregado.
  const r = azar()
  const estado = k < 2 ? 'pendiente' : k < 2 + ESPERAN ? 'pagado' : k < 2 + ESPERAN + LISTOS ? 'preparando' : k < 32 + ESPERAN + LISTOS ? 'enviado' : r < 0.03 ? 'cancelado' : r < 0.045 ? 'reembolsado' : 'entregado'
  const cola = k - 2
  let creado = estado === 'pendiente' ? ya - entre(3, 12) * 60_000 : estado === 'pagado' ? ya - (0.4 + cola * (ESPERAN > 20 ? 0.3 : 3.1)) * H : estado === 'preparando' ? ya - (22 + (cola - ESPERAN) * 5) * H : ya - (30 + (k / PEDIDOS) * DIAS * 24) * H
  // Algunos entregados caen hoy y ayer, para que las ventas del día no sean solo lo que espera.
  if (estado === 'entregado' && azar() < 0.04) creado = ya - entre(2, 190) * H
  const g = de(gente)
  const lleva = new Map<number, number>()
  for (let n = azar() < 0.55 ? 1 : entre(2, 4); n > 0; n--) lleva.set((azar() < 0.6 ? de(preferidos) : de(conFoto)).id, azar() < 0.72 ? 1 : entre(2, 3))
  const l = [...lleva].map(([pid, cant]) => ({ ...prods.find((p) => p.id === pid)!, cant }))
  const sub = l.reduce((a, p) => a + Math.round(Number(p.precio) * 100) * p.cant, 0)
  const desc = azar() < 0.12 ? Math.floor(sub * 0.1) : 0
  const env = sub >= 90000 ? 0 : g.l[1] === 'Jalisco' ? 8000 : 12000
  const total = sub - desc + env
  const pagado = ['pendiente', 'cancelado'].includes(estado) ? null : creado + entre(1, 6) * 60_000
  const prep = pagado && !['pagado'].includes(estado) ? pagado + entre(1, 9) * H * 0.5 : null
  const enviado = ['enviado', 'entregado'].includes(estado) ? (prep ?? creado) + entre(1, 6) * H : null
  const entregado = estado === 'entregado' ? enviado! + entre(20, 70) * H : null
  const fol = folio()
  ped.push(`(${[id, t(fol), t(estado), t(enviado ? de(PAQ) : null), t(enviado ? String(entre(1e9, 9e9)) + entre(10, 99) : null), t(g.nombre), t(g.email), t(g.tel), t(g.calle), t(g.l[3]), t(g.l[0]), t(g.l[1]), t(g.l[2]), t(azar() < 0.35 ? de(['Portón blanco, tocar fuerte', 'Entre Pino y Roble', 'Dejar con el vigilante']) : ''), sub, desc, env, total, t(desc ? 'BIENVENIDA' : null), t(azar() < 0.1 ? de(['Es para regalo, ¿pueden ponerle una nota?', 'Por favor entregar después de las 4']) : null), t(f(creado)), t(f(entregado ?? enviado ?? prep ?? pagado ?? creado)), t(f(pagado)), t(f(enviado)), t(f(entregado))].join(',')})`)
  l.forEach((p, o) => items.push(`(${o + 1}, ${id}, '${id}-${o}', ${p.id}, ${t(p.nombre)}, ${Math.round(Number(p.precio) * 100)}, ${p.cant})`))
  const pasos: [string | null, string, string, number][] = [[null, 'pendiente', 'Cliente', creado]]
  if (pagado) pasos.push(['pendiente', 'pagado', 'PayPal', pagado])
  if (prep) pasos.push(['pagado', 'preparando', POR(k), prep])
  if (enviado) pasos.push(['preparando', 'enviado', POR(k + 1), enviado])
  if (entregado) pasos.push(['enviado', 'entregado', POR(k + 2), entregado])
  if (estado === 'cancelado') pasos.push(['pendiente', 'cancelado', 'Sistema', creado + H])
  if (estado === 'reembolsado') pasos.push(['preparando', 'reembolsado', POR(0), creado + 9 * H])
  pasos.forEach(([d, a, por, x], o) => hist.push(`(${o + 1}, ${id}, 'h${id}-${o}', ${t(d)}, ${t(a)}, ${t(f(x))}, ${t(por)})`))
  if (pagado) pagos.push(`(${id}, 'paypal', 'PRUEBA-${id}', 'paypal:PRUEBA-${id}', ${total}, 'MXN', ${t(estado === 'reembolsado' ? 'reembolsado' : 'capturado')}, 'CAP-${id}')`)
}
const mete = async (cab: string, l: string[]) => { for (let i = 0; i < l.length; i += 400) await q(`INSERT INTO ${cab} VALUES ${l.slice(i, i + 400).join(',')}`) }
await mete('pedidos (id, folio, estado, paqueteria, guia, cliente_nombre, cliente_email, cliente_telefono, envio_calle, envio_colonia, envio_ciudad, envio_estado, envio_cp, envio_referencias, subtotal_centavos, descuento_centavos, envio_centavos, total_centavos, cupon_codigo, notas, created_at, updated_at, pagado_en, enviado_en, entregado_en)', ped)
await mete('pedidos_items (_order, _parent_id, id, producto_id, nombre, precio_unitario_centavos, cantidad)', items)
await mete('pedidos_historial (_order, _parent_id, id, de, a, fecha, por)', hist)
await mete('pagos (pedido_id, proveedor, referencia, clave, monto_centavos, moneda, estado, captura_id)', pagos)
await q(`SELECT setval('pedidos_id_seq', ${primero + PEDIDOS})`)

const [adm, ven, alm] = ['admin', 'ventas', 'almacen'].map((r) => personal.find((p) => p.rol === r) ?? personal[0])
const [ea, eb] = await q(`SELECT id, folio FROM pedidos WHERE estado = 'enviado' ORDER BY enviado_en DESC LIMIT 2`)
const mov = [
  [alm, 'cambiar_estado', 'pedidos', ea.id, `pedido ${ea.folio}: preparando → enviado`, { estado: ['preparando', 'enviado'], paqueteria: [null, 'Estafeta'] }, 0.3],
  [alm, 'editar', 'productos', conFoto[2].id, `Editó ${conFoto[2].nombre}`, { stock: [4, 30] }, 1.4],
  [ven, 'cambiar_estado', 'pedidos', eb.id, `pedido ${eb.folio}: enviado → entregado`, { estado: ['enviado', 'entregado'] }, 3],
  [adm, 'editar', 'productos', conFoto[5].id, `Editó ${conFoto[5].nombre}`, { precio: [200, 220], presentacion: ['', 'Gotero 30 ml'] }, 20],
  [ven, 'crear', 'cupones', 1, 'Creó cupón BIENVENIDA', null, 27],
  [adm, 'exportar', 'pedidos', null, 'Exportó pedidos', null, 30],
  [alm, 'iniciar_sesion', 'usuarios', alm.id, `Inició sesión`, null, 46],
] as const
await q(`INSERT INTO bitacora (usuario_id, nombre_usuario, rol, accion, coleccion, documento, resumen, cambios, created_at) VALUES ${mov.map(([p, a, c, d, r, x, h]) => `(${p.id}, ${t(p.nombre)}, ${t(p.rol)}, ${t(a)}, ${t(c)}, ${t(d)}, ${t(r)}, ${x ? t(JSON.stringify(x)) : 'NULL'}, ${t(f(ya - h * H))})`).join(',')}`)
await payload.updateGlobal({ slug: 'envio', data: { costo: 120, gratisDesde: 900, paqueteria: 'Estafeta', zonas: [{ nombre: 'Zona metropolitana', estados: ['Jalisco'], costo: 80, gratisDesde: 900 }] } as never })
await q('ANALYZE')
console.log(`Listo: ${PEDIDOS} pedidos, ${prods.length} productos y ${CLIENTES} clientes inventados.`)
process.exit(0)
