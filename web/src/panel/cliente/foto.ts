/** Subir una foto con su avance real. `fetch` no lo da; XMLHttpRequest sí. */
import { Fallo } from '../api'

export interface Subida {
  id: number
  foto: string
}
/** `al(1)` significa que ya llegó completa y el servidor la está acomodando. */
export function subirFoto(archivo: Blob, nombre: string, slug: string, al: (avance: number) => void): Promise<Subida> {
  return new Promise((si, no) => {
    const x = new XMLHttpRequest()
    const f = new FormData()
    const ext = archivo.type === 'image/webp' ? 'webp' : archivo.type === 'image/png' ? 'png' : 'jpg'
    f.append('file', new File([archivo], `foto-panel-${slug || 'nuevo'}-${Date.now().toString(36)}.${ext}`, { type: archivo.type }))
    f.append('_payload', JSON.stringify({ alt: nombre }))
    x.open('POST', '/api/medios')
    x.upload.onprogress = (e) => e.lengthComputable && al(e.loaded / e.total)
    x.upload.onload = () => al(1)
    x.onerror = () => no(new Fallo('No hay conexión', 0))
    x.onload = () => {
      const j = (() => {
        try {
          return JSON.parse(x.responseText)
        } catch {
          return null
        }
      })()
      if (x.status >= 400 || !j?.doc) return no(new Fallo(x.status === 401 || x.status === 403 ? 'Tu sesión se cerró o tu rol no puede subir fotos.' : x.status === 413 ? 'La foto pesa demasiado.' : 'No se pudo guardar la foto. Intenta con otra.', x.status === 403 ? 401 : x.status))
      si({ id: j.doc.id, foto: `/api/medios/file/${encodeURIComponent(j.doc.sizes?.chica?.filename ?? j.doc.filename)}` })
    }
    x.send(f)
  })
}
