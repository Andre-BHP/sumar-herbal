/** Peticiones del panel desde el navegador. */
export class Fallo extends Error {
  constructor(message: string, readonly estado: number) {
    super(message)
  }
}

export async function pedir<T>(ruta: string, datos?: unknown, op: { keepalive?: boolean } = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos ?? {}), credentials: 'same-origin', ...op })
  } catch {
    throw new Fallo('No hay conexión', 0)
  }
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Fallo((j as { detail?: string }).detail ?? 'Algo salió mal. Intenta de nuevo.', r.status)
  return j as T
}

export const entrar = (email: string, clave: string) => pedir('/api/panel/entrar', { email, clave })
export const salir = () => pedir('/api/usuarios/logout')
export const renovar = () => pedir('/api/usuarios/refresh-token')
