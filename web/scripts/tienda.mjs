// Abre la tienda y el panel en esta computadora con un solo comando: npm run tienda
// Enciende la base local, compila solo si algo cambió, arranca como en producción (rápido) con pagos simulados y dice
// qué dirección abrir. Ctrl + C apaga todo lo que encendió. Otro puerto: npm run tienda -- 3001
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { setTimeout as espera } from 'node:timers/promises'

const WEB = path.resolve(import.meta.dirname, '..')
process.chdir(WEB)
const PUERTO = Number(process.argv[2] ?? process.env.TIENDA_PUERTO ?? 3000)
const PG = { nombre: process.env.TIENDA_PG_NOMBRE ?? 'dev', puerto: Number(process.env.TIENDA_PG_PUERTO ?? 54329), base: 'tienda' }
const SITIO = `http://localhost:${PUERTO}`
const di = (t) => console.log(t)
const mal = (t) => {
  if (cerrando) return
  console.error('\n' + t + '\n')
  apaga(1)
}

const hijos = []
let base
let cerrando = false
function apaga(codigo = 0) {
  if (cerrando) return
  cerrando = true
  // En Windows un proceso no cierra a sus hijos: se cierra el árbol completo de la tienda. La base se apaga sola, en orden,
  // al soltarle la entrada (`pg-local.mjs`), y se le da tiempo de terminar.
  if (base?.exitCode === null) base.on('exit', () => process.exit(codigo)).stdin.end()
  for (const h of hijos.filter((h) => h.exitCode === null)) {
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(h.pid), '/T', '/F'], { stdio: 'ignore' })
    else h.kill('SIGINT')
  }
  process.exitCode = codigo
  setTimeout(() => process.exit(codigo), base ? 15_000 : 4000).unref()
}
process.on('SIGINT', () => {
  if (!cerrando) di('\nApagando la tienda y la base…')
  apaga(0)
})
process.on('SIGTERM', () => apaga(0))
// Cerrar la ventana sin Ctrl + C también apaga todo.
process.on('SIGHUP', () => apaga(0))

const ocupado = (puerto) =>
  new Promise((si) => {
    const s = net.connect({ host: '127.0.0.1', port: puerto }, () => (s.destroy(), si(true)))
    s.on('error', () => si(false))
  })
/** Si lo que ocupa el puerto de la base responde como PostgreSQL. */
async function contesta() {
  const { default: pg } = await import('pg')
  const c = new pg.Client({ connectionString: `postgresql://postgres:postgres@127.0.0.1:${PG.puerto}/${PG.base}`, connectionTimeoutMillis: 5000 })
  c.on('error', () => {})
  return c.connect().then(() => (c.end(), true), () => false)
}
/** Qué programa tiene el puerto, para decirlo con su nombre. */
function quien(puerto) {
  if (process.platform !== 'win32') return ''
  try {
    const f = execFileSync('netstat', ['-ano', '-p', 'tcp'], { encoding: 'utf8' }).split('\n').find((l) => l.includes(`:${puerto} `) && /LISTEN/i.test(l))
    const pid = f?.trim().split(/\s+/).at(-1)
    const n = pid && execFileSync('tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], { encoding: 'utf8' }).match(/^"([^"]+)"/)?.[1]
    return n ? ` (${n}, proceso ${pid})` : ''
  } catch {
    return ''
  }
}

/** Huella de lo que cambia la compilación. Los valores de .env entran a la huella, nunca se escriben. */
function huella(...rutas) {
  const h = crypto.createHash('sha256')
  const mete = (f) => {
    if (!fs.existsSync(f)) return
    if (fs.statSync(f).isDirectory()) return fs.readdirSync(f).sort().forEach((x) => mete(path.join(f, x)))
    h.update(f).update(fs.readFileSync(f))
  }
  rutas.forEach(mete)
  return h.digest('hex').slice(0, 16)
}

if (await ocupado(PUERTO)) mal(`El puerto ${PUERTO} ya está ocupado por otro programa${quien(PUERTO)}.\nSi es la tienda en otra ventana, ábrela en ${SITIO} o ciérrala ahí con Ctrl + C.\nTambién puedes abrirla en otro puerto:  npm run tienda -- ${PUERTO + 1}`)
else if (!fs.existsSync('.env')) mal('Falta el archivo web/.env. Copia .env.example como .env y llena los valores.')
else await abre()

async function abre() {
  if (await ocupado(PG.puerto)) {
    if (!(await contesta())) return mal(`El puerto ${PG.puerto} de la base está ocupado, pero no contesta${quien(PG.puerto)}.\nReinicia la computadora y vuelve a intentar.`)
    di('La base de datos ya estaba encendida.')
  } else {
    di('Encendiendo la base de datos…')
    // En su propia consola oculta: Ctrl + C o cerrar la ventana no le llegan directo. Si la base se cierra a la vez que la
    // tienda, una conexión a medias se queda con el puerto.
    base = spawn(process.execPath, ['scripts/pg-local.mjs', PG.nombre, String(PG.puerto), PG.base], { stdio: ['pipe', 'pipe', 'pipe'], detached: process.platform === 'win32', windowsHide: true, env: { ...process.env, PG_CON_TIENDA: '1' } })
    base.stdin.on('error', () => {})
    let dijo = ''
    const listo = new Promise((si) => {
      const oye = (d) => ((dijo += d), /PostgreSQL local listo/.test(dijo) && si(true))
      base.stdout.on('data', oye)
      base.stderr.on('data', oye)
      base.on('exit', () => si(false))
    })
    if (!(await Promise.race([listo, espera(90_000, false)]))) return mal('La base de datos no encendió. Lo último que dijo:\n' + dijo.trim().split('\n').slice(-5).join('\n'))
  }
  const env = {
    ...process.env,
    DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${PG.puerto}/${PG.base}`,
    APP_ENTORNO: 'desarrollo', PAGOS_SIMULADOS: '1', NEXT_PUBLIC_URL_SITIO: SITIO,
    NODE_OPTIONS: '--no-deprecation --max-old-space-size=8000',
  }
  const corre = async (guion, ...a) => {
    const r = spawnSync(process.execPath, [guion, ...a], { stdio: 'inherit', env })
    await espera(100) // deja llegar un Ctrl + C dado mientras corría, para no anunciarlo como falla
    return r
  }
  const PAYLOAD = 'node_modules/payload/bin.js', NEXT = 'node_modules/next/dist/bin/next'
  const NOTA = '.next/tienda.json'
  const antes = (() => {
    try {
      return JSON.parse(fs.readFileSync(NOTA, 'utf8'))
    } catch {
      return {}
    }
  })()
  const ahora = { tablas: `${PG.nombre} ${huella('src/payload', 'src/payload.config.ts')}`, codigo: `${SITIO} ${huella('src', 'public', 'next.config.ts', 'package-lock.json', '.env')}` }
  if (antes.tablas !== ahora.tablas) {
    di('Revisando las tablas…')
    const r = await corre(PAYLOAD, 'run', 'scripts/esquema.ts')
    if (r.status === 3) {
      di('La base está vacía: se cargan los productos.')
      if ((await corre(PAYLOAD, 'run', 'scripts/cargar-productos.ts')).status) return mal('No se pudieron cargar los productos. Arriba dice por qué.')
    } else if (r.status) return mal('No se pudieron revisar las tablas. Arriba dice por qué.')
  }
  if (cerrando) return
  if (antes.codigo !== ahora.codigo || !fs.existsSync('.next/BUILD_ID')) {
    di('Hubo cambios: se prepara la tienda (dos o tres minutos, solo esta vez)…')
    if ((await corre(NEXT, 'build', '--webpack')).status) return mal('No se pudo preparar la tienda. Arriba dice por qué.')
  } else di('Sin cambios desde la última vez: abre directo.')
  if (cerrando) return
  fs.writeFileSync(NOTA, JSON.stringify(ahora))
  const t = spawn(process.execPath, [NEXT, 'start', '-p', String(PUERTO)], { stdio: ['ignore', 'pipe', 'inherit'], env })
  hijos.push(t)
  t.stdout.on('data', (d) => String(d).split('\n').filter((l) => l.trim() && !/Next\.js|Local:|Network:|Starting|Ready in|✓/.test(l)).forEach((l) => di(l)))
  t.on('exit', () => cerrando || mal('La tienda se cerró sola. Arriba dice por qué.'))
  for (let i = 0; i < 60 && !(await fetch(`${SITIO}/panel/entrar`).then((r) => r.ok, () => false)); i++) await espera(500)
  // Una base nueva no tiene cuentas: se dice dónde crear la primera (la clave la escribe la persona).
  const sinCuentas = await fetch(`${SITIO}/api/usuarios/init`).then((r) => r.json()).then((r) => r.initialized === false, () => false)
  if (cerrando) return
  di(`\nLista. Abre en tu navegador:\n\n  Tienda   ${SITIO}\n  Panel    ${SITIO}/panel\n${sinCuentas ? `\nTodavía no hay ninguna cuenta. Crea la primera, una sola vez, en ${SITIO}/admin\n` : ''}\nLos pagos son simulados: no se cobra nada. Para apagar todo, Ctrl + C.\n`)
}
