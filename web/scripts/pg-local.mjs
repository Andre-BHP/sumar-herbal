// PostgreSQL embebido solo para desarrollo y pruebas (no hay Docker en esta máquina).
// Datos fuera de OneDrive: %LOCALAPPDATA%\sumar-herbal\pg\<nombre>. Uso: node scripts/pg-local.mjs [nombre] [puerto] [base]
// La base se crea en UTF-8 como en producción: el clúster de Windows nace en WIN1252 y rechaza
// caracteres como la flecha o los emojis. La base vieja «sumar» (WIN1252, estados anteriores) se deja intacta.
import EmbeddedPostgres from 'embedded-postgres'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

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
const salir = async () => { await pg.stop(); process.exit(0) }
process.on('SIGINT', salir)
process.on('SIGTERM', salir)
