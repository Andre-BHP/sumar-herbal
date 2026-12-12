// Levanta un PostgreSQL embebido aparte (puerto 54330) con una base nueva para cada corrida.
import EmbeddedPostgres from 'embedded-postgres'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

let pg: EmbeddedPostgres
export async function setup() {
  const dir = join(process.env.LOCALAPPDATA ?? '.', 'sumar-herbal', 'pg', 'prueba')
  pg = new EmbeddedPostgres({ databaseDir: dir, port: 54330, user: 'postgres', password: 'postgres', persistent: true })
  if (!existsSync(join(dir, 'PG_VERSION'))) await pg.initialise()
  await pg.start()
  // UTF-8 como en producción (el clúster de Windows nace en WIN1252).
  const c = pg.getPgClient('postgres')
  await c.connect()
  await c.query('DROP DATABASE IF EXISTS prueba WITH (FORCE)')
  await c.query(`CREATE DATABASE prueba ENCODING 'UTF8' TEMPLATE template0 LC_COLLATE 'C' LC_CTYPE 'C'`)
  await c.end()
}
export async function teardown() {
  await pg?.stop()
}
