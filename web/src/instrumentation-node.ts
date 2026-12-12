/** Solo en Node: barrido de apartados vencidos cada minuto. */
import { liberarVencidos } from './comercio/casos'
import { contenedor } from './servicios/contenedor'

if (process.env.NEXT_PHASE !== 'phase-production-build') {
  setInterval(async () => {
    try {
      const c = await contenedor()
      const n = await liberarVencidos(c.almacen, c.reloj)
      if (n) console.info(`[Tienda] Apartados vencidos liberados: ${n}`)
    } catch (e) {
      console.error('[Tienda] Error al liberar apartados', e)
    }
  }, 60_000).unref?.()
}
