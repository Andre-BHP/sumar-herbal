import { request } from '@playwright/test';
import datos from './datos-prueba.json' with { type: 'json' };

/** Antes de las pruebas: repone existencias en la base local con la cuenta de administración de prueba. */
export default async function preparar(): Promise<void> {
  const api = await request.newContext({ baseURL: 'http://localhost:8000' });
  const login = await api.post('/api/cuenta/login', { data: { email: datos.admin_email, password: datos.admin_password } });
  if (!login.ok()) throw new Error('Corre antes: python -m scripts.admin_prueba (en backend/)');
  const { access_token } = await login.json();
  const h = { Authorization: `Bearer ${access_token}` };
  const productos = await (await api.get('/api/admin/productos', { headers: h })).json();
  for (const p of productos) await api.put(`/api/admin/productos/${p.id}`, { headers: h, data: { stock: 99 } });
  await api.dispose();
}
