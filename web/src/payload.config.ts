import { postgresAdapter, sql } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { es } from '@payloadcms/translations/languages/es'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Usuarios } from './payload/colecciones/usuarios'
import { Medios } from './payload/colecciones/medios'
import { Productos } from './payload/colecciones/productos'
import { Pedidos } from './payload/colecciones/pedidos'
import { EventosWebhook, Pagos } from './payload/colecciones/pagos'
import { Envio } from './payload/globales/envio'
import { Cupones } from './payload/colecciones/cupones'
import { Bitacora } from './payload/colecciones/bitacora'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const r2 = !!process.env.S3_BUCKET

export default buildConfig({
  admin: {
    user: Usuarios.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' | Sumar Herbal' },
    // Renueva el token mientras el panel está abierto.
    autoRefresh: true,
    components: {
      beforeDashboard: ['/payload/admin/Tablero#Tablero'],
      graphics: { Icon: '/payload/admin/Marca#Icono', Logo: '/payload/admin/Marca#Logo' },
    },
  },
  i18n: { supportedLanguages: { es }, fallbackLanguage: 'es' },
  collections: [Pedidos, Pagos, Cupones, Productos, Medios, Usuarios, Bitacora, EventosWebhook],
  globals: [Envio],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  serverURL: process.env.NEXT_PUBLIC_URL_SITIO || '',
  cors: [process.env.NEXT_PUBLIC_URL_SITIO || 'http://localhost:3000'],
  csrf: [process.env.NEXT_PUBLIC_URL_SITIO || 'http://localhost:3000'],
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '' },
    migrationDir: path.resolve(dirname, 'migraciones'),
    push: process.env.APP_ENTORNO !== 'produccion',
  }),
  sharp,
  graphQL: { disable: true },
  // Búsqueda tolerante a errores: pg_trgm, función sin acentos e índice GIN (idempotente).
  onInit: async (payload) => {
    const db = (payload.db as any).drizzle
    await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`)
    // Los trabajadores del build inician a la vez: si dos crean lo mismo, Postgres responde
    // «tuple concurrently updated». Se crea solo si falta y un choque así no detiene el arranque.
    const crear = async (q: string) => {
      try {
        await db.execute(sql.raw(q))
      } catch (e) {
        if (!/concurrently updated|already exists/i.test(String((e as Error)?.cause ?? e))) throw e
      }
    }
    await crear(`DO $f$ BEGIN IF to_regprocedure('sin_acentos(text)') IS NULL THEN CREATE FUNCTION sin_acentos(t text) RETURNS text IMMUTABLE LANGUAGE sql AS $$ SELECT translate(lower(t), 'áéíóúüñ', 'aeiouun') $$; END IF; END $f$`)
    await crear(`CREATE INDEX IF NOT EXISTS productos_busqueda_trgm ON productos USING gin (sin_acentos(nombre || ' ' || coalesce(objetivo,'') || ' ' || coalesce(descripcion,'')) gin_trgm_ops)`)
  },
  plugins: [
    s3Storage({
      enabled: r2,
      collections: { medios: true },
      bucket: process.env.S3_BUCKET || '',
      config: {
        endpoint: process.env.S3_ENDPOINT,
        region: 'auto',
        forcePathStyle: true,
        credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID || '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '' },
      },
    }),
  ],
})
