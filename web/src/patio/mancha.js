// Corre en mancha.worker.js; devuelve dos imágenes (Blob).
const TAU = Math.PI * 2, S = 512
const nuevo = () => {
  if (typeof document === 'undefined') return new OffscreenCanvas(S, S)
  const c = document.createElement('canvas'); c.width = c.height = S; return c
}

// Mancha de extracto: borde líquido y redondo (pocos lóbulos, sin fibras), gotitas sueltas y una orilla brillante.
export async function crearMancha() {
  const c = nuevo(), o = nuevo()
  // Sin tarjeta de video: leer de ella para sacar la imagen la detenía medio segundo, y con ella la página.
  const op = { willReadFrequently: true }, g = c.getContext('2d', op), h = o.getContext('2d', op); if (!g || !h) return null
  const r = Math.random, C = S / 2, R = S * 0.28
  const ondas = [2, 3, 5, 7].map((f, k) => ({ f, a: 0.07 / (k + 1) * (0.6 + r() * 0.8), p: r() * TAU }))
  const lobulos = Array.from({ length: 4 + Math.floor(r() * 3) }, () => ({ ang: r() * TAU, ancho: 0.22 + r() * 0.2, largo: 0.06 + r() * 0.12 }))
  const N = 360, pts = []; let rmin = Infinity
  for (let i = 0; i < N; i++) {
    const t = i / N * TAU; let k = 1
    for (const a of ondas) k += a.a * Math.sin(a.f * t + a.p)
    for (const d of lobulos) { const dt = Math.atan2(Math.sin(t - d.ang), Math.cos(t - d.ang)); k += d.largo * Math.exp(-((dt / d.ancho) ** 2)) }
    const rr = R * k; rmin = Math.min(rmin, rr); pts.push([C + Math.cos(t) * rr, C + Math.sin(t) * rr])
  }
  const contorno = x => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath() }
  g.fillStyle = '#000'; g.filter = 'blur(2px)'; contorno(g); g.fill()
  for (let i = 0; i < 14; i++) { const a = r() * TAU, d = R * (1.18 + r() * 0.4); g.beginPath(); g.arc(C + Math.cos(a) * d, C + Math.sin(a) * d, R * (0.012 + r() * 0.04), 0, TAU); g.fill() }
  h.strokeStyle = '#000'; h.lineJoin = 'round'; h.filter = 'blur(2px)'; h.lineWidth = S * 0.016; contorno(h); h.stroke()
  h.globalAlpha = 0.4; h.lineWidth = S * 0.045; h.filter = 'blur(7px)'; contorno(h); h.stroke()
  const [mancha, orilla] = await Promise.all([c, o].map(x => x.convertToBlob ? x.convertToBlob() : new Promise(r => x.toBlob(r))))
  return { mancha, orilla, solido: rmin * 0.97 / S }
}
