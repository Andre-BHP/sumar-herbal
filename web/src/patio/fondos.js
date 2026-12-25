// Fondos y efectos del catálogo, escritos para esta tienda a partir de dos ideas de React Bits (reactbits.dev, David Haz):
// Topography (curvas de nivel que avanzan) y Halftone Reveal (semitono que deja ver el color bajo el cursor).
// No se copió su código: React Bits usa MIT + Commons Clause, que no permite redistribuir sus componentes ni versiones portadas.
// Todo se pausa fuera de vista o con la pestaña oculta y respeta prefers-reduced-motion.

// En celular los fondos se dibujan una vez y se quedan quietos: rehacerlos 60 veces por segundo le quita cuadros al desplazamiento.
const quieto = () => matchMedia('(prefers-reduced-motion: reduce),(pointer:coarse),(max-device-width:820px)').matches
const tinta = e => getComputedStyle(e).color

// Ruido de valor 2D suave (sin dependencias)
const H = new Uint8Array(512); { const p = [...Array(256).keys()]; let s = 7; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1);[p[i], p[j]] = [p[j], p[i]] } for (let i = 0; i < 512; i++) H[i] = p[i & 255] }
const fade = t => t * t * (3 - 2 * t), hv = (x, y) => H[H[x & 255] + (y & 255)] / 255
function ruido(x, y) { const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi); const a = hv(xi, yi), b = hv(xi + 1, yi), c = hv(xi, yi + 1), d = hv(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v }
const relieve = (x, z) => ruido(x, z) * 0.6 + ruido(x * 2.1 + 9, z * 2.1) * 0.28 + ruido(x * 4.3, z * 4.3 + 3) * 0.12

// Curvas de nivel: un terreno de líneas en perspectiva que avanza despacio. El cursor levanta el terreno.
export function topografia(lienzo, seccion) {
  const c = lienzo.getContext('2d'), movil = innerWidth < 760, N = movil ? 15 : 22, cur = { x: -1, y: -1, k: 0, meta: 0 }
  let W = 0, A = 0, z = 0, previo = 0, id = 0, visible = false, color = '#000', alfa = 0.42
  const medir = () => { const r = Math.min(devicePixelRatio || 1, 1.5); W = lienzo.clientWidth; A = lienzo.clientHeight; lienzo.width = W * r; lienzo.height = A * r; c.setTransform(r, 0, 0, r, 0, 0); color = tinta(lienzo); dibujar() }
  function dibujar() {
    c.clearRect(0, 0, W, A); c.strokeStyle = color; c.lineJoin = 'round'
    const paso = movil ? 14 : 10, horizonte = A * 0.12
    for (let k = 0; k < N; k++) {
      const p = (k + (z % 1)) / N, prof = Math.pow(p, 1.7), y0 = horizonte + prof * A * 0.98, esc = 0.25 + prof * 1.1, zz = Math.floor(z) - k
      c.globalAlpha = alfa * Math.min(1, p * 2.5) * (0.55 + prof * 0.45); c.lineWidth = 0.6 + prof * 1.1; c.beginPath()
      for (let x = -paso; x <= W + paso; x += paso) {
        let h = relieve(x / W * 3.2 * (1.4 - prof * 0.5) + 11, zz * 0.21) * 90 * esc
        if (cur.k > 0.01) { const dx = x - cur.x, dy = y0 - cur.y; h += Math.exp(-(dx * dx + dy * dy) / (2 * 140 * 140)) * 55 * esc * cur.k }
        const y = y0 - h; x === -paso ? c.moveTo(x, y) : c.lineTo(x, y)
      }
      c.stroke()
    }
    c.globalAlpha = 1
  }
  const ciclo = t => {
    id = 0; if (!visible || document.hidden) return
    const dt = Math.min(0.05, (t - previo) / 1000 || 0.016); previo = t
    z += dt * 0.32; cur.k += (cur.meta - cur.k) * Math.min(1, dt * 6); dibujar(); id = requestAnimationFrame(ciclo)
  }
  const anda = () => { if (!id && visible && !document.hidden && !quieto()) { previo = 0; id = requestAnimationFrame(ciclo) } }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; anda() }).observe(seccion)
  document.addEventListener('visibilitychange', anda)
  seccion.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = lienzo.getBoundingClientRect(); cur.x = e.clientX - r.left; cur.y = e.clientY - r.top; cur.meta = 1; if (quieto()) { cur.k = 1; dibujar() } }, { passive: true })
  seccion.addEventListener('pointerleave', () => { cur.meta = 0; if (quieto()) { cur.k = 0; dibujar() } })
  addEventListener('resize', medir); document.addEventListener('tema', () => { color = tinta(lienzo); dibujar() })
  medir()
}

// Semitono: los frascos de la cabecera de cada línea se ven como impresión de puntos; bajo el cursor aparece la foto en color.
export function semitono(caja) {
  const imgs = [...caja.querySelectorAll('img')], lienzo = document.createElement('canvas'), c = lienzo.getContext('2d'), CELDA = 4
  lienzo.setAttribute('aria-hidden', 'true'); lienzo.className = 'semitono'
  const cab = caja.closest('.cab-linea'), fotos = document.createElement('canvas'), puntos = document.createElement('canvas')
  let W = 0, A = 0, r = 1, foco = { x: 0, y: 0, k: 0, meta: 0 }, id = 0
  async function preparar() {
    if (!lienzo.isConnected) caja.append(lienzo)
    await Promise.all(imgs.map(i => i.decode().catch(() => {})))
    r = Math.min(devicePixelRatio || 1, 2); W = caja.clientWidth; A = caja.clientHeight; if (!W || !A) return
    for (const k of [lienzo, fotos, puntos]) { k.width = Math.round(W * r); k.height = Math.round(A * r) }
    const f = fotos.getContext('2d', { willReadFrequently: true }); f.setTransform(r, 0, 0, r, 0, 0); f.clearRect(0, 0, W, A)
    for (const i of imgs) f.drawImage(i, i.offsetLeft, i.offsetTop, i.offsetWidth, i.offsetHeight)
    // muestra de baja resolución: un píxel por celda
    const cw = Math.ceil(W / CELDA), ch = Math.ceil(A / CELDA), m = document.createElement('canvas'); m.width = cw; m.height = ch
    const mc = m.getContext('2d', { willReadFrequently: true }); mc.drawImage(fotos, 0, 0, cw, ch); const d = mc.getImageData(0, 0, cw, ch).data
    const p = puntos.getContext('2d'), col = tinta(caja), clara = /\d+/g.test(col) && col.match(/\d+/g).slice(0, 3).reduce((a, b) => a + +b, 0) > 380
    p.setTransform(r, 0, 0, r, 0, 0); p.clearRect(0, 0, W, A); p.fillStyle = col
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4, a = d[i + 3] / 255; if (a < 0.08) continue
      const L = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255, v = Math.min(1, Math.max(0, ((clara ? L : 1 - L) - 0.12) / 0.8)) ** 1.7 * 0.94 + 0.06, rad = CELDA * 0.56 * Math.sqrt(v * a)
      p.beginPath(); p.arc(x * CELDA + CELDA / 2 + (y % 2) * CELDA / 2, y * CELDA + CELDA / 2, rad, 0, 6.283); p.fill()
    }
    caja.classList.add('con-semitono'); pintar()
  }
  const capa = document.createElement('canvas'), cc = capa.getContext('2d')
  function pintar() {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, lienzo.width, lienzo.height)
    if (foco.k < 0.01) { c.drawImage(puntos, 0, 0); return }
    const R = 120 * foco.k * r, x = foco.x * r, y = foco.y * r, g = c.createRadialGradient(x, y, R * 0.35, x, y, R)
    g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)')
    if (capa.width !== lienzo.width || capa.height !== lienzo.height) { capa.width = lienzo.width; capa.height = lienzo.height }
    // color dentro del círculo
    c.drawImage(fotos, 0, 0); c.globalCompositeOperation = 'destination-in'; c.fillStyle = g; c.fillRect(0, 0, lienzo.width, lienzo.height); c.globalCompositeOperation = 'source-over'
    // puntos fuera del círculo
    cc.clearRect(0, 0, capa.width, capa.height); cc.drawImage(puntos, 0, 0); cc.globalCompositeOperation = 'destination-out'; cc.fillStyle = g; cc.fillRect(0, 0, capa.width, capa.height); cc.globalCompositeOperation = 'source-over'
    c.drawImage(capa, 0, 0)
  }
  const anima = () => { id = 0; foco.k += (foco.meta - foco.k) * (quieto() ? 1 : 0.2); pintar(); if (Math.abs(foco.meta - foco.k) > 0.01) id = requestAnimationFrame(anima) }
  cab.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const q = caja.getBoundingClientRect(); foco.x = e.clientX - q.left; foco.y = e.clientY - q.top; foco.meta = Math.hypot(Math.max(0, Math.abs(foco.x - W / 2) - W / 2), Math.max(0, Math.abs(foco.y - A / 2) - A / 2)) < 160 ? 1 : 0; if (!id) id = requestAnimationFrame(anima) }, { passive: true })
  cab.addEventListener('pointerleave', () => { foco.meta = 0; if (!id) id = requestAnimationFrame(anima) })
  // en táctil no hay cursor: se ve la foto normal
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) { new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); preparar() } }, { rootMargin: '300px' }).observe(caja); addEventListener('resize', () => caja.classList.contains('con-semitono') && preparar()); document.addEventListener('tema', () => caja.classList.contains('con-semitono') && preparar()) }
}
