/** Peticiones del panel en la demostración: reemplaza a src/panel/api.ts al compilar (scripts/demo-pages.mjs). Nada sale del navegador. */
import { atiende, Rechazo } from '@/demo/panel/base'

export class Fallo extends Error {
  constructor(message: string, readonly estado: number) {
    super(message)
  }
}
export async function pedir<T>(ruta: string, datos?: unknown, _op?: { keepalive?: boolean }): Promise<T> {
  await new Promise((k) => setTimeout(k, 120))
  try {
    return atiende(ruta, datos ?? {}) as T
  } catch (e) {
    if (e instanceof Rechazo) throw new Fallo(e.message, e.estado)
    throw e
  }
}
export const entrar = async (_email: string, _clave: string) => ({})
export const salir = async () => ({})
export const renovar = async () => ({})
