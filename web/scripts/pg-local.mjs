// PostgreSQL embebido solo para desarrollo y pruebas (no hay Docker en esta máquina).
// Datos fuera de OneDrive: %LOCALAPPDATA%\sumar-herbal\pg\<nombre>. Uso: node scripts/pg-local.mjs [nombre] [puerto] [base]
// La base se crea en UTF-8 como en producción: el clúster de Windows nace en WIN1252 y rechaza
// caracteres como la flecha o los emojis. La base vieja «sumar» (WIN1252, estados anteriores) se deja intacta.
import EmbeddedPostgres from 'embedded-postgres'
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

const nombre = process.argv[2] ?? 'dev'
const puerto = Number(process.argv[3] ?? 54329)
const base = process.argv[4] ?? 'tienda'
const dir = join(process.env.LOCALAPPDATA ?? '.', 'sumar-herbal', 'pg', nombre)
const pg = new EmbeddedPostgres({ databaseDir: dir, port: puerto, user: 'postgres', password: 'postgres', persistent: true })

if (!existsSync(join(dir, 'PG_VERSION'))) await pg.initialise()
await pg.start()
const admin = pg.getPgClient('postgres')
await admin.connect()
const existe = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [base])
if (!existe.rowCount) await admin.query(`CREATE DATABASE "${base}" ENCODING 'UTF8' TEMPLATE template0 LC_COLLATE 'C' LC_CTYPE 'C'`)
await admin.end()
const c = pg.getPgClient(base)
await c.connect()
await c.query('CREATE EXTENSION IF NOT EXISTS pg_trgm')
await c.end()
console.log(`PostgreSQL local listo en postgresql://postgres:postgres@127.0.0.1:${puerto}/${base}`)
// Se apaga con pg_ctl, que espera a todos sus procesos. `pg.stop()` los mata de golpe en Windows y a veces uno queda vivo con el puerto.
const PG_CTL = resolve(import.meta.dirname, '../node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe')
let saliendo = false
const salir = async () => {
  if (saliendo) return
  saliendo = true
  const bien = existsSync(PG_CTL) && spawnSync(PG_CTL, ['stop', '-D', dir, '-m', 'fast', '-t', '10'], { stdio: 'ignore', windowsHide: true }).status === 0
  if (!bien && existsSync(join(dir, 'postmaster.pid'))) await pg.stop()
  process.exit(0)
}
process.on('SIGINT', salir)
process.on('SIGTERM', salir)
// `npm run tienda` la enciende con este aviso: si la tienda desaparece, aunque sea de golpe, la base se apaga sola.
if (process.env.PG_CON_TIENDA) process.stdin.on('close', salir).on('error', salir).resume()
