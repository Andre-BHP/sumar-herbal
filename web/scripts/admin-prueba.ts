/** Cuenta de administración de prueba para las pruebas de recorrido. Se niega a correr en producción. */
import config from '@payload-config'
import { getPayload } from 'payload'
import datos from '../tests/datos-prueba.json' with { type: 'json' }
import { clavePrueba } from '../tests/clave-prueba'

if (process.env.APP_ENTORNO === 'produccion') throw new Error('No se crea la cuenta de prueba en producción.')
const payload = await getPayload({ config })
const previo = await payload.find({ collection: 'usuarios', where: { email: { equals: datos.adminEmail } }, limit: 1, overrideAccess: true })
const data = { nombre: 'Admin Prueba', email: datos.adminEmail, password: clavePrueba(), rol: 'admin' as const }
if (previo.docs[0]) await payload.update({ collection: 'usuarios', id: previo.docs[0].id, data, overrideAccess: true })
else await payload.create({ collection: 'usuarios', data, overrideAccess: true })
console.log('Cuenta de administración de prueba lista.')
process.exit(0)
