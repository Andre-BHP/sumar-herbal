// El patio 3D en un hilo aparte: así dibujar nunca detiene el desplazamiento ni los toques. Lo maneja puente.ts.
import { crearPatio, desplaza } from './escena.js'

let patio = null, lienzo = null
const cola = []

// La escena lee el tamaño y los puntos por píxel como si estuviera en la página.
const medidas = ({ ancho, alto, dpr }) => { lienzo.clientWidth = ancho; lienzo.clientHeight = alto; self.devicePixelRatio = dpr }
const cuadro = () => new Promise((r) => requestAnimationFrame(r))

async function crear({ fuentes, logo, ...d }) {
  lienzo = d.lienzo
  // Si la tarjeta de video se reinicia o quita el contexto, la página vuelve a la imagen fija (Patio.tsx).
  lienzo.addEventListener('webglcontextlost', () => self.postMessage({ cae: 'contexto perdido' }))
  medidas(d.medidas)
  await Promise.all(fuentes.map(async ([familia, url, rasgos]) => self.fonts.add(await new FontFace(familia, `url(${url})`, rasgos).load())))
  patio = await crearPatio({ ...d.opciones, lienzo, logo })
  self.postMessage({ creado: true })
  cola.splice(0).forEach(([m, a]) => patio[m](...a))
  await patio.listo
  await cuadro(); await cuadro()
  self.postMessage({ listo: true })
  // Zonas que se pueden tocar: diez veces por segundo y solo si cambiaron.
  let antes = '', vueltas = 0
  setInterval(() => {
    if (++vueltas % 20 === 0) self.postMessage({ sigo: true }) // cada 2 s: así se nota si este hilo se murió
    const zonas = patio.zonas(), llave = JSON.stringify(zonas)
    if (llave !== antes) { antes = llave; self.postMessage({ zonas }) }
  }, 100)
}

self.onmessage = ({ data: d }) => {
  if (d.crear) crear(d.crear).catch((e) => self.postMessage({ error: String(e?.message ?? e) }))
  else if (d.desplaza != null) desplaza(d.desplaza)
  else if (d.medidas) { medidas(d.medidas); self.dispatchEvent(new Event('resize')) }
  else if (patio) patio[d.m](...d.a)
  else cola.push([d.m, d.a])
}
