// Versión de la escena 3D: cambia sola cuando cambia su código. Con ella caduca lo que cada teléfono recuerda de la prueba
// (src/patio/modo.js). La usan next.config.ts y scripts/demo-pages.mjs.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export const version3d = (web) => {
  const h = crypto.createHash('sha1')
  for (const f of ['escena.js', 'plantas.js', 'frascos.js', 'patio.worker.js']) h.update(fs.readFileSync(path.join(web, 'src', 'patio', f), 'utf8').replaceAll('\r', ''))
  return h.digest('hex').slice(0, 8)
}
