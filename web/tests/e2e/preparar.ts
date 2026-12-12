import { request } from '@playwright/test'
import datos from '../datos-prueba.json' with { type: 'json' }
import { clavePrueba } from '../clave-prueba'

/** Repone existencias con la cuenta de administración de prueba (API REST de Payload). */
export default async function preparar(): Promise<void> {
  const api = await request.newContext({ baseURL: 'http://localhost:3000', extraHTTPHeaders: { Origin: 'http://localhost:3000' } })
  const login = await api.post('/api/usuarios/login', { data: { email: datos.adminEmail, password: clavePrueba() } })
  if (!login.ok()) throw new Error('Corre antes: npm run admin:prueba')
  const productos = await (await api.get('/api/productos?limit=200&depth=0')).json()
  for (const p of productos.docs) await api.patch(`/api/productos/${p.id}`, { data: { stock: 99, ventaEnLinea: true, activo: true } })
  await api.post('/api/usuarios/logout')
  await api.dispose()
}
