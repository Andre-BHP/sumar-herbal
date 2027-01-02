// El frasco que se toma con la mano. Con la página baja solo esto y la imagen. El 3D se adelanta cuando la página ya cargó, el frasco lleva un rato a la vista (o se le acerca el ratón) y no se pidió ahorrar datos; si no, al primer toque.
// <div class="giro" data-slug="..."> <img class="giro-foto"> <button class="giro-abre">Gíralo</button> ... </div>
const quieto = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const ahorra = () => !!navigator.connection?.saveData || matchMedia('(prefers-reduced-data: reduce)').matches || /2g/.test(navigator.connection?.effectiveType || '')
let sabe; const puede = () => sabe ??= prueba3d()
const prueba3d = () => { if (navigator.connection?.saveData || new URLSearchParams(location.search).has('sin3d')) return false; try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); const ok = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); return ok } catch { return false } }

// Sin 3D (ahorro de datos, equipo que no puede o falla): la misma imagen, que se acerca y se recorre de lado.
function lupa(caja, foto) {
  let z = 1, x = 0
  const pon = () => { const a = foto.clientWidth * (z - 1) * 0.16; x = Math.max(-a, Math.min(a, x)); foto.style.transform = `translateX(${x}px) scale(${z})` }
  foto.style.transformOrigin = '50% 69%'; foto.style.transition = quieto ? '' : 'transform .2s ease-out'
  return { tipo: 'imagen', gira: d => { x -= d * 160; pon() }, acerca: k => { z = Math.max(1, Math.min(2.6, z * k)); pon() }, cambia: () => { z = z > 1.3 ? 1 : 2.4; pon() }, suelta() {}, cierra() { foto.style.transform = '' }, get zoom() { return z } }
}

export function prepara(caja) {
  const foto = caja.querySelector('.giro-foto'), abre = caja.querySelector('.giro-abre'), mando = caja.querySelector('.giro-mando'), dedos = new Map()
  let v = null, pidiendo = null, toque = null, ultimo = 0, separa = 0, pend = 0
  const estado = s => { caja.dataset.estado = s; mando.hidden = s !== 'abierto'; abre.hidden = s === 'abierto'; abre.textContent = s === 'pidiendo' ? 'Un momento' : 'Gíralo' }
  const pide = () => pidiendo ||= (async () => {
    const t0 = performance.now(); estado('pidiendo')
    if (puede()) try { v = await (await import('./visor.js')).abre(caja, foto, { quieto }) } catch (e) { console.warn('[giro] sin 3D:', e.message); v = null }
    if (fuera) { v?.cierra(); return v = null }
    v ||= lupa(caja, foto); estado('abierto'); caja.dataset.modo = v.tipo; foto.style.rotate = ''; if (pend) { v.gira(pend, true); pend = 0 } caja.dataset.espera = Math.round(performance.now() - t0); return v
  })()
  const cierra = () => { v?.cierra(); v = pidiendo = null; dedos.clear(); estado('cerrado'); if (caja.isConnected) abre.focus({ preventScroll: true }) }
  let fuera = false // la persona ya cambió de página
  caja.addEventListener('pointerdown', async e => {
    if (e.target.closest('button') && !e.target.closest('.giro-abre')) return
    dedos.set(e.pointerId, e); caja.setPointerCapture?.(e.pointerId); toque = { x: e.clientX, y: e.clientY, t: e.timeStamp, movio: false }
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; separa = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }
    // con el dedo, deslizar la página también empieza aquí: se abre al soltar sin mover, o al jalar de lado
    if (e.pointerType !== 'touch' || v || dedos.size > 1) toma()
  })
  const toma = async () => { await pide(); if (dedos.size) v?.toma?.() }
  caja.addEventListener('pointermove', e => {
    const a = dedos.get(e.pointerId); if (!a) return
    if (toque && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 8) toque.movio = true
    if (!pidiendo && toque?.movio && Math.abs(e.clientX - toque.x) > Math.abs(e.clientY - toque.y)) toma()
    dedos.set(e.pointerId, e)
    if (!v) { pend += (e.clientX - a.clientX) / foto.clientWidth * 2.1; if (!quieto) foto.style.rotate = `${Math.max(-3, Math.min(3, pend * 4))}deg`; return } // mientras baja, la imagen ya contesta
    if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY); if (separa) v.acerca(d / separa); separa = d }
    else v.gira((e.clientX - a.clientX) / foto.clientWidth * 2.1)
  })
  const fin = e => {
    if (!dedos.delete(e.pointerId)) return
    separa = 0; v?.suelta(); if (e.type === 'pointerup' && !pidiendo && !toque?.movio) pide()
    if (e.type === 'pointerup' && toque && !toque.movio && e.timeStamp - toque.t < 300) { if (e.timeStamp - ultimo < 320) { v?.cambia(); ultimo = 0 } else ultimo = e.timeStamp }
  }
  caja.addEventListener('pointerup', fin); caja.addEventListener('pointercancel', fin)
  abre.addEventListener('click', e => { if (e.detail === 0) pide().then(() => mando.querySelector('button').focus({ preventScroll: true })) })
  mando.addEventListener('click', e => { const q = e.target.closest('button')?.dataset.q; if (q === 'mas') v?.acerca(1.5); if (q === 'menos') v?.acerca(1 / 1.5); if (q === 'cierra') cierra() })
  caja.addEventListener('keydown', e => {
    if (!v) return
    const k = { ArrowLeft: () => v.gira(-0.2, true), ArrowRight: () => v.gira(0.2, true), '+': () => v.acerca(1.3), '-': () => v.acerca(1 / 1.3), Escape: cierra }[e.key]
    if (k) { k(); e.preventDefault() }
  })
  const alSalir = () => v?.cierra(); addEventListener('pagehide', alSalir)
  // adelanta la descarga sin abrir el 3D
  const adelanta = async () => { if (pidiendo || ahorra() || !puede()) return; try { await (await import('./visor.js')).baja(); caja.dataset.listo = '' } catch { /* se pide al tocar */ } }
  // quien pasa de largo no lo paga: hace falta quedarse viendo el frasco o acercarle la mano
  let espera = 0, ojo = null; const ya = () => { clearTimeout(espera); ojo?.disconnect(); if (!fuera) (window.requestIdleCallback || (f => setTimeout(f, 300)))(adelanta, { timeout: 2500 }) }
  const mira = () => { if (fuera) return; caja.addEventListener('pointerenter', ya, { once: true }); ojo = new IntersectionObserver(l => { clearTimeout(espera); if (l.at(-1).isIntersecting) espera = setTimeout(ya, 5000) }, { threshold: 0.4 }); ojo.observe(foto) }
  document.readyState === 'complete' ? mira() : addEventListener('load', mira, { once: true })
  estado('cerrado'); return { pide, cierra, suelta() { fuera = true; clearTimeout(espera); ojo?.disconnect(); removeEventListener('load', mira); v?.cierra(); v = null; removeEventListener('pagehide', alSalir) }, get visor() { return v } }
}
