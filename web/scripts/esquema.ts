/** Pone al día las tablas de la base local (lo mismo que hace `npm run dev` al abrir) y dice si ya hay productos. */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const { totalDocs } = await payload.count({ collection: 'productos', overrideAccess: true })
process.exit(totalDocs ? 0 : 3)
