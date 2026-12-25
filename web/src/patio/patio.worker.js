// El patio 3D en un hilo aparte: así dibujar nunca detiene el desplazamiento ni los toques. Lo manejan puente.ts y, antes de
// que React arranque, pronto.js. Este archivo es chico a propósito: pide las letras, el logo y los reflejos mientras baja three.js.
import { recursos } from './recursos.js'

let patio = null, lienzo = null, mueve = null, cerrado = false, cuenta = 0
const cola = []

// La escena lee el tamaño y los puntos por píxel como si estuviera en la página.
const medidas = ({ ancho, alto, dpr }) => { lienzo.clientWidth = ancho; lienzo.clientHeight = alto; self.devicePixelRatio = dpr }
// Lo que dice la escena: cómo salió la prueba, si se aligeró o si va tan lento que se cierra (se suelta la memoria de video).
const aviso = (d) => {
  if (d.cae) { cerrado = true; setTimeout(() => patio?.destruir()) }
  self.postMessage(d)
}
const cuadro = () => new Promise((r) => requestAnimationFrame(r))

async function crear({ base, slugs, ...d }) {
  performance.mark('patio:worker')
  lienzo = d.lienzo
  // Si la tarjeta de video se reinicia o quita el contexto, la página vuelve a la imagen fija (Patio.tsx).
  lienzo.addEventListener('webglcontextlost', () => self.postMessage({ cae: 'contexto perdido' }))
  medidas(d.medidas)
  const trae = recursos(base, self.fonts)
  const { crearPatio, desplaza, LINEAS, PRODUCTOS, oscuro } = await import('./todo.js')
  if (mueve != null) desplaza(mueve)
  mueve = desplaza
  const productos = PRODUCTOS.filter((p) => slugs.includes(p.slug)), lineas = LINEAS.filter((l) => productos.some((p) => p.linea === l.id))
  patio = await crearPatio({ ...d.opciones, lienzo, lineas, productos, oscuro, recursos: trae, aviso })
  self.postMessage({ creado: true })
  cola.splice(0).forEach(([m, a]) => patio[m](...a))
  await patio.listo
  if (cerrado) return
  await cuadro(); await cuadro()
  self.postMessage({ listo: true })
  // Zonas que se pueden tocar: diez veces por segundo y solo si cambiaron.
  let antes = '', vueltas = 0
  setInterval(() => {
    if (cerrado) return
    // Solo con el panel ?medir=1 (medir.ts): cuadros que el 3D dibujó en el último segundo.
    if (cuenta && vueltas % 10 === 0) { const n = patio.hechos(); self.postMessage({ cps: n - cuenta }); cuenta = n || 1 }
    if (++vueltas % 20 === 0) self.postMessage({ sigo: true }) // cada 2 s: así se nota si este hilo se murió
    const zonas = patio.zonas(), llave = JSON.stringify(zonas)
    if (llave !== antes) { antes = llave; self.postMessage({ zonas }) }
  }, 100)
}

self.onmessage = ({ data: d }) => {
  if (d.crear) crear(d.crear).catch((e) => self.postMessage({ error: String(e?.message ?? e) }))
  else if (d.cuenta != null) cuenta = d.cuenta ? patio?.hechos() || 1 : 0
  else if (d.desplaza != null) typeof mueve === 'function' ? mueve(d.desplaza) : (mueve = d.desplaza)
  else if (d.medidas) { medidas(d.medidas); self.dispatchEvent(new Event('resize')) }
  else if (patio) patio[d.m](...d.a)
  else cola.push([d.m, d.a])
}
