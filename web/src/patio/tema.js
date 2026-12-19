// Tema claro, oscuro o como el equipo. Adaptado del cambio con tinta de Memoires (servicios/theme.ts y tinta.ts):
// aquí una gota de extracto cae del gotero y, al tocar la página, se extiende como una mancha de tintura
// que deja ver el otro tema (View Transitions con máscara). Sin View Transitions, fundido corto;
// con movimiento reducido, fundido de 150 ms y sin gota.
const LLAVE = 'sumar-tema', TAU = Math.PI * 2, S = 512
const leer = () => { try { const v = localStorage.getItem(LLAVE); return v === 'claro' || v === 'oscuro' ? v : 'sistema' } catch { return 'sistema' } }

// Mancha de extracto: borde líquido y redondo (pocos lóbulos, sin fibras), gotitas sueltas y una orilla brillante.
function crearMancha() {
  const c = document.createElement('canvas'), o = document.createElement('canvas'); c.width = c.height = o.width = o.height = S
  const g = c.getContext('2d'), h = o.getContext('2d'); if (!g || !h) return null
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
  return { mancha: c.toDataURL(), orilla: o.toDataURL(), solido: rmin * 0.97 / S }
}

export function crearTema(alCambiar, durante = () => {}) {
  const raiz = document.documentElement, medio = matchMedia('(prefers-color-scheme: dark)'), reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  let eleccion = leer(), lista = null, corriendo = false
  const modo = () => eleccion === 'sistema' ? (medio.matches ? 'oscuro' : 'claro') : eleccion
  const aplicar = () => { const o = modo() === 'oscuro'; raiz.classList.toggle('oscuro', o); document.querySelector('meta[name=theme-color]')?.setAttribute('content', o ? '#0e141c' : '#fff5ea'); alCambiar(o, eleccion) }
  const prepara = () => { const f = () => { lista ??= crearMancha() }; 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 300) }
  medio.addEventListener('change', () => { if (eleccion === 'sistema') aplicar() })
  aplicar(); if (!reduce()) prepara()

  // La gota cae desde el gotero hasta un punto un poco más abajo y ahí revienta.
  const cae = (x, y) => new Promise(listo => {
    const d = document.createElement('span'), baja = Math.min(170, innerHeight * 0.2); d.className = 'gota-cae'; d.setAttribute('aria-hidden', 'true'); document.body.append(d)
    const a = d.animate([{ transform: `translate(${x}px,${y}px) scale(.3)` }, { transform: `translate(${x}px,${y + 8}px) scale(1)`, offset: 0.25 }, { transform: `translate(${x}px,${y + baja}px) scale(.92,1.15)`, offset: 0.92 }, { transform: `translate(${x}px,${y + baja + 3}px) scale(1.5,.55)` }],
      { duration: 380, easing: 'cubic-bezier(.55,0,.9,.6)', fill: 'forwards' })
    a.finished.then(() => listo({ gota: d, x, y: y + baja + 3 }), () => listo({ gota: d, x, y: y + baja }))
  })

  async function poner(siguiente, desde) {
    if (corriendo) return
    const antes = modo(); eleccion = siguiente
    try { siguiente === 'sistema' ? localStorage.removeItem(LLAVE) : localStorage.setItem(LLAVE, siguiente) } catch {}
    if (modo() === antes) { aplicar(); return }
    if (!document.startViewTransition) { raiz.classList.add('tema-funde'); aplicar(); setTimeout(() => raiz.classList.remove('tema-funde'), 260); return }
    corriendo = true
    const m = reduce() ? null : (lista ?? crearMancha()); lista = null
    let punto = desde ?? { x: innerWidth / 2, y: innerHeight * 0.3 }, gota = null
    const pa = document.querySelector('.paso.activo'), cg = pa && getComputedStyle(pa).getPropertyValue('--muro').trim(); cg ? raiz.style.setProperty('--gota-c', cg) : raiz.style.removeProperty('--gota-c')
    if (m) { const c = await cae(punto.x, punto.y); gota = c.gota; punto = { x: c.x, y: c.y } }
    const clases = ['tema-cambia', m ? 'gota' : 'tema-suave']; raiz.classList.add(...clases)
    let orilla = null
    if (m) { raiz.style.setProperty('--gota-mancha', `url("${m.mancha}")`); raiz.style.setProperty('--gota-orilla', `url("${m.orilla}")`) }
    const t = document.startViewTransition(() => {
      gota?.remove(); aplicar(); durante(true); if (!m) return
      orilla = document.createElement('div'); orilla.className = 'gota-orilla'; orilla.setAttribute('aria-hidden', 'true')
      orilla.style.setProperty('--gx', punto.x + 'px'); orilla.style.setProperty('--gy', punto.y + 'px'); document.body.append(orilla)
    })
    const fin = () => { durante(false); raiz.classList.remove(...clases); raiz.style.removeProperty('--gota-mancha'); raiz.style.removeProperty('--gota-orilla'); orilla?.remove(); gota?.remove(); corriendo = false; if (m) prepara() }
    t.finished.then(fin, fin)
    if (!m) return
    const { x, y } = punto, lejos = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), lado = lejos / m.solido * 1.04
    const en = l => ({ maskSize: `${l}px ${l}px`, maskPosition: `${x - l / 2}px ${y - l / 2}px` })
    // Empieza rápido, como el líquido al caer, y frena al extenderse.
    const op = { duration: 1250, easing: 'cubic-bezier(.3,.62,.32,1)', fill: 'both' }
    t.ready.then(() => {
      raiz.animate([en(0), en(lado)], { ...op, pseudoElement: '::view-transition-new(root)' })
      raiz.animate([{ ...en(0), opacity: 1 }, { ...en(lado * 0.65), opacity: 0.9, offset: 0.65 }, { ...en(lado), opacity: 0 }], { ...op, pseudoElement: '::view-transition-new(gota-orilla)' })
    }, () => {})
  }
  return { modo, eleccion: () => eleccion, poner, alternar: desde => poner(modo() === 'oscuro' ? 'claro' : 'oscuro', desde) }
}
