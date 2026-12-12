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
  await pg.dropDatabase('prueba').catch(() => {})
  await pg.createDatabase('prueba')
}
export async function teardown() {
  await pg?.stop()
}
