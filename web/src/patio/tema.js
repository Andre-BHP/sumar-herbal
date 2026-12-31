// Tema claro, oscuro o como el equipo. Adaptado del cambio con tinta de Memoires (servicios/theme.ts y tinta.ts):
// aquí una gota de extracto cae del gotero y, al tocar la página, se extiende como una mancha de tintura
// que deja ver el otro tema (View Transitions con máscara). Sin View Transitions, fundido corto;
// con movimiento reducido, fundido de 150 ms y sin gota.
const LLAVE = 'sumar-tema'
const leer = () => { try { const v = localStorage.getItem(LLAVE); return v === 'claro' || v === 'oscuro' ? v : 'sistema' } catch { return 'sistema' } }

// La mancha se dibuja en un worker (mancha.js) para no trabar la página.
const enWorker = () => new Promise(r => {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return r(null)
  const w = new Worker(new URL('./mancha.worker.js', import.meta.url)), fin = m => { w.terminate(); r(m) }
  w.onmessage = e => fin(e.data); w.onerror = () => fin(null); w.postMessage(0)
})
async function pedirMancha() {
  const m = (await enWorker().catch(() => null)) ?? (await (await import('./mancha.js')).crearMancha()); if (!m) return null
  return { mancha: URL.createObjectURL(m.mancha), orilla: URL.createObjectURL(m.orilla), solido: m.solido }
}

export function crearTema(alCambiar, durante = () => {}, colores = ['#fff5ea', '#0e141c']) {
  const raiz = document.documentElement, medio = matchMedia('(prefers-color-scheme: dark)'), reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  let eleccion = leer(), lista = null, corriendo = false
  const modo = () => eleccion === 'sistema' ? (medio.matches ? 'oscuro' : 'claro') : eleccion
  const aplicar = () => { const o = modo() === 'oscuro'; raiz.classList.toggle('oscuro', o); document.querySelector('meta[name=theme-color]')?.setAttribute('content', colores[o ? 1 : 0]); alCambiar(o, eleccion) }
  // La mancha se dibuja cuando alguien se acerca al botón, no al abrir la página: ahí detenía el primer recorrido hasta 0.9 s.
  const prepara = e => { if (!reduce() && e.target.closest?.('[data-tema],.menu-tema')) lista ??= pedirMancha() }
  for (const n of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(n, prepara, { passive: true })
  medio.addEventListener('change', () => { if (eleccion === 'sistema') aplicar() })
  aplicar()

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
    const pide = reduce() ? null : (lista ?? pedirMancha()); lista = null
    let punto = desde ?? { x: innerWidth / 2, y: innerHeight * 0.3 }, gota = null
    const pa = document.querySelector('.paso.activo'), cg = pa && getComputedStyle(pa).getPropertyValue('--muro').trim(); cg ? raiz.style.setProperty('--gota-c', cg) : raiz.style.removeProperty('--gota-c')
    // La gota cae mientras se termina de dibujar su mancha.
    let m = null
    if (pide) { const [c, n] = await Promise.all([cae(punto.x, punto.y), pide.catch(() => null)]); m = n; gota = c.gota; punto = { x: c.x, y: c.y } }
    const clases = ['tema-cambia', m ? 'gota' : 'tema-suave']; raiz.classList.add(...clases)
    let orilla = null
    if (m) { raiz.style.setProperty('--gota-mancha', `url("${m.mancha}")`); raiz.style.setProperty('--gota-orilla', `url("${m.orilla}")`) }
    const t = document.startViewTransition(() => {
      gota?.remove(); aplicar(); durante(true); if (!m) return
      orilla = document.createElement('div'); orilla.className = 'gota-orilla'; orilla.setAttribute('aria-hidden', 'true')
      orilla.style.setProperty('--gx', punto.x + 'px'); orilla.style.setProperty('--gy', punto.y + 'px'); document.body.append(orilla)
    })
    const fin = () => { durante(false); raiz.classList.remove(...clases); raiz.style.removeProperty('--gota-mancha'); raiz.style.removeProperty('--gota-orilla'); orilla?.remove(); gota?.remove(); corriendo = false; if (m) { URL.revokeObjectURL(m.mancha); URL.revokeObjectURL(m.orilla) } }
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
