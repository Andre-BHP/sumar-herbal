/** La foto elegida en la demostración se queda en la pestaña: reemplaza a src/panel/cliente/foto.ts al compilar. */
import { ponFoto } from '@/demo/panel/base'

export interface Subida {
  id: number
  foto: string
}
export async function subirFoto(archivo: Blob, _nombre: string, _slug: string, al: (avance: number) => void): Promise<Subida> {
  for (const a of [0.3, 0.7, 1]) {
    al(a)
    await new Promise((k) => setTimeout(k, 160))
  }
  return ponFoto(URL.createObjectURL(archivo))
}
