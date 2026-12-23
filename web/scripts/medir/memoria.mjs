// Busca la caída de la pestaña a 1440 de noche: repite cargar, armar el 3D, recorrer y fotografiar en el MISMO navegador, y anota
// la memoria de cada proceso, la de video y la libre del equipo. ABIERTAS=1 no cierra las páginas (se detiene con menos de
// 900 MB libres, para no tumbar lo demás). Uso: node scripts/medir/memoria.mjs URL [veces=8] [ancho=1440]
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import os from 'node:os'

const [url, veces = '8', ancho = '1440'] = process.argv.slice(2), w = +ancho, MB = (n) => Math.round(n / 1048576)
const srv = await chromium.launchServer({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist'] })
const b = await chromium.connect(srv.wsEndpoint()), cdp = await b.newBrowserCDPSession()
const mide = async () => {
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo')
  const ids = processInfo.map((x) => x.id).join(',')
  const s = execFileSync('powershell', ['-NoProfile', '-Command', `
    Get-Process -Id ${ids} -EA 0 | % { "p $($_.Id) $($_.PrivateMemorySize64)" }
    (Get-Counter '\\GPU Process Memory(*)\\Total Committed' -EA 0).CounterSamples | % { if ($_.InstanceName -match 'pid_(\\d+)_' -and (${ids}) -contains [int]$Matches[1]) { "g $($Matches[1]) $([long]$_.CookedValue)" } }
    $o = Get-CimInstance Win32_OperatingSystem; "l $($o.FreePhysicalMemory*1024) $($o.FreeVirtualMemory*1024)"`], { encoding: 'utf8' })
  const f = s.trim().split(/\r?\n/).map((x) => x.split(' ')), tipo = (id) => processInfo.find((x) => String(x.id) === id)?.type
  const suma = (l, t) => MB(f.filter((x) => x[0] === l && (!t || tipo(x[1]) === t)).reduce((a, x) => a + +x[2], 0))
  const l = f.find((x) => x[0] === 'l') ?? []
  return `pestañas ${suma('p', 'renderer')} MB, proceso de video ${suma('p', 'GPU')} MB, memoria de video ${suma('g')} MB | equipo libre ${MB(+l[1])} MB (con paginación ${MB(+l[2])} MB)`
}
console.log(`equipo ${MB(os.totalmem())} MB; al abrir: ${await mide()}`)
let caidas = 0
for (let n = 1; n <= +veces; n++) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 800 ? 844 : 900 }, deviceScaleFactor: w < 800 ? 2 : 1, isMobile: w < 800, hasTouch: w < 800 })
  await ctx.addInitScript(() => localStorage.setItem('sumar-tema', 'oscuro'))
  const p = await ctx.newPage(), avisos = []
  let paso = 'cargar'
  p.on('crash', () => { caidas++; avisos.push(`SE CAYÓ al ${paso}`) })
  p.on('pageerror', (e) => avisos.push(e.message.slice(0, 120)))
  p.on('console', (m) => /3D|context/i.test(m.text()) && avisos.push(m.text().slice(0, 120)))
  let m = ''
  try {
    await p.goto(url)
    await p.mouse.move(20, 300)
    await p.mouse.wheel(0, 1)
    await p.waitForFunction(() => window.patio, null, { timeout: 60000 })
    for (const i of [0, 1, 3, 5]) {
      paso = `patio ${i}`
      await p.evaluate((i) => scrollTo({ top: i ? (i + 0.18) * document.querySelector('.paso').offsetHeight : 0, behavior: 'instant' }), i)
      await p.waitForTimeout(1500)
      await p.screenshot()
    }
    m = await mide()
  } catch (e) { avisos.push(e.message.split('\n')[0]); m ||= await mide().catch(() => '') }
  console.log(`#${n} ${m} ${avisos.join(' | ')}`)
  if (!process.env.ABIERTAS) await ctx.close().catch(() => {})
  else if (+(m.match(/paginación (\d+)/)?.[1] ?? 9999) < 900) { console.log('freno: queda poca memoria'); break }
}
await new Promise((r) => setTimeout(r, 3000))
console.log(`al cerrar todas: ${await mide()}\ncaídas: ${caidas}`)
srv.kill()
process.exit(0)
