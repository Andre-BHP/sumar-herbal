/** Cuentas de prueba (administración, ventas y almacén) para las pruebas de recorrido. Se niega a correr en producción. */
import config from '@payload-config'
import { getPayload } from 'payload'
import datos from '../tests/datos-prueba.json' with { type: 'json' }
import { clavePrueba } from '../tests/clave-prueba'

if (process.env.APP_ENTORNO === 'produccion') throw new Error('No se crea la cuenta de prueba en producción.')
const payload = await getPayload({ config })
const cuentas = [
  { nombre: 'Admin Prueba', email: datos.adminEmail, rol: 'admin' as const },
  { nombre: 'Ventas Prueba', email: datos.ventasEmail, rol: 'ventas' as const },
  { nombre: 'Almacén Prueba', email: datos.almacenEmail, rol: 'almacen' as const },
]
for (const c of cuentas) {
  const previo = await payload.find({ collection: 'usuarios', where: { email: { equals: c.email } }, limit: 1, overrideAccess: true })
  const data = { ...c, password: clavePrueba() }
  if (previo.docs[0]) await payload.update({ collection: 'usuarios', id: previo.docs[0].id, data, overrideAccess: true })
  else await payload.create({ collection: 'usuarios', data, overrideAccess: true })
}
console.log('Cuentas de prueba listas: administración, ventas y almacén.')
process.exit(0)
