/**
 * Letras que se vuelven trazo bajo el cursor (idea de Tech Text, React Bits, dis-149; código propio, sin su librería).
 * Solo con ratón y sin movimiento reducido. Las letras van en spans ocultos al lector; el título conserva su texto
 * en aria-label.
 */
export function trazos(titulo: HTMLElement | null) {
  if (!titulo || titulo.dataset.trazos) return
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  titulo.dataset.trazos = '1'
  const texto = titulo.textContent ?? ''
  titulo.setAttribute('aria-label', texto)
  titulo.textContent = ''
  const letras = [...texto].map((ch) => {
    const s = document.createElement('span')
    s.className = 'trazo'
    s.setAttribute('aria-hidden', 'true')
    s.textContent = ch
    titulo.append(s)
    return s
  })
  let centros: { x: number; y: number }[] = []
  const medir = () =>
    (centros = letras.map((s) => {
      const r = s.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }))
  let pend = 0
  titulo.addEventListener('pointerenter', medir)
  titulo.addEventListener('pointermove', (e) => {
    if (pend) return
    pend = requestAnimationFrame(() => {
      pend = 0
      if (!centros.length) medir()
      letras.forEach((s, i) => {
        const c = centros[i]
        s.classList.toggle('vector', Math.hypot(e.clientX - c.x, e.clientY - c.y) < 70)
      })
    })
  })
  titulo.addEventListener('pointerleave', () => letras.forEach((s) => s.classList.remove('vector')))
  addEventListener('scroll', () => (centros = []), { passive: true })
}
