// PostgreSQL embebido solo para desarrollo y pruebas (no hay Docker en esta máquina).
// Datos fuera de OneDrive: %LOCALAPPDATA%\sumar-herbal\pg\<nombre>. Uso: node scripts/pg-local.mjs [nombre] [puerto]
import EmbeddedPostgres from 'embedded-postgres'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const nombre = process.argv[2] ?? 'dev'
const puerto = Number(process.argv[3] ?? 54329)
const dir = join(process.env.LOCALAPPDATA ?? '.', 'sumar-herbal', 'pg', nombre)
const pg = new EmbeddedPostgres({ databaseDir: dir, port: puerto, user: 'postgres', password: 'postgres', persistent: true })

if (!existsSync(join(dir, 'PG_VERSION'))) await pg.initialise()
await pg.start()
try {
  await pg.createDatabase('sumar')
} catch {
  /* ya existe */
}
const c = pg.getPgClient('sumar')
await c.connect()
await c.query('CREATE EXTENSION IF NOT EXISTS pg_trgm')
await c.end()
console.log(`PostgreSQL local listo en postgresql://postgres:postgres@127.0.0.1:${puerto}/sumar`)
const salir = async () => { await pg.stop(); process.exit(0) }
process.on('SIGINT', salir)
process.on('SIGTERM', salir)
