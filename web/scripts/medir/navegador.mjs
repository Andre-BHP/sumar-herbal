// Edge con ventana y tarjeta de video. cerrar() termina el proceso de golpe: el cierre normal tarda 20 s en esta máquina.
import { chromium } from '@playwright/test'

export async function abrir(equipo) {
  const servidor = await chromium.launchServer({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist'] })
  const b = await chromium.connect(servidor.wsEndpoint())
  const ctx = await b.newContext(equipo === 'celular' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : equipo === 'movil' ? { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } })
  return { b, ctx, p: await ctx.newPage(), cerrar: () => servidor.kill() }
}
