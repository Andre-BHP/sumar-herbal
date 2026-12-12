import { crearPatio } from './escena.js'
import { crearTema } from './tema.js'
import { topografia, semitono } from './fondos.js'
import { LINEAS, PRODUCTOS, PALETAS } from './datos.js'

const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)]
const D = window.DATOS, quieto = matchMedia('(prefers-reduced-motion:reduce)').matches, movil = innerWidth <= 820
const prods = PRODUCTOS.map(p => ({ ...p, ...D.productos[p.slug] })), por = s => prods.find(p => p.slug === s), pesos = n => '$' + n.toLocaleString('es-MX')
const deLinea = id => prods.filter(p => p.linea === id), indice = id => LINEAS.findIndex(l => l.id === id)
const actual = Object.fromEntries(LINEAS.map(l => [l.id, l.inicial])), raiz = document.documentElement
// Cada paleta lleva su contrario (--o-*) para el tema oscuro; ver oscuro.py
const viste = (e, p) => { const a = PALETAS[p.paleta], o = D.oscuro.paletas[p.paleta]; for (const k in a) { e.style.setProperty('--' + k, a[k]); e.style.setProperty('--o-' + k, o[k]) } }
const N = LINEAS.length; let patio = null

// Recorrido: el scroll mueve la cámara de patio en patio.
const pasos = $$('.paso'), fotos = $$('.escena img'), ruta = $$('.ruta a')
$$('.frascos img').forEach(i => { i.src = D.fotos[i.dataset.de] })
const lugar = () => Math.max(0, Math.min(N, scrollY / pasos[0].offsetHeight - 0.17))
const posicion = () => {
  if (ficha.open) return
  const s = lugar(), tienda = $('#todos').getBoundingClientRect().top
  patio?.ir(s); patio?.activar(tienda > 0 && !document.hidden)
  const c = Math.round(s), fuera = Math.abs(s - c) > 0.3
  pasos.forEach((p, i) => p.classList.toggle('activo', i === c && !fuera))
  ruta.forEach((a, i) => i + 1 === c && tienda > innerHeight * 0.5 ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'))
  $('.titular').style.cssText = s > 0.16 ? 'opacity:0;transform:translateY(30px);pointer-events:none;visibility:hidden' : ''
  if (!patio) fotos.forEach((f, i) => f.classList.toggle('ve', i === c))
}
const ficha = $('#ficha'), bolsa = $('#bolsa')
addEventListener('scroll', posicion, { passive: true }); addEventListener('resize', posicion); document.addEventListener('visibilitychange', posicion); posicion()
// Las puertas llevan justo al punto donde la cámara ya llegó.
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), i = a ? indice(a.hash.slice(1)) : -1; if (i < 0) return
  e.preventDefault(); if (bolsa.open) bolsa.close(); vePatio(i)
})
const vePatio = i => scrollTo({ top: (i + 1.18) * pasos[0].offsetHeight, behavior: quieto ? 'instant' : 'smooth' })

// El ratón: mira, entra a un patio desde arriba y abre el producto al tocarlo.
const punto = e => [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]
const blanco = (e, marca) => {
  if (marca) patio?.elegir(-1, 0, 0, true)
  if (!patio || e.target.closest?.('a,button,input,dialog,.rotulo,.titular,.azulejos,.pie-pagina,.barra')) return null
  const s = lugar(), [x, y] = punto(e); if (s < 0.2) { const i = patio.cuarto(x, y); return i < 0 ? null : { entra: i } }
  const i = Math.round(s) - 1; if (i < 0 || Math.abs(s - 1 - i) >= 0.3) return null
  const sl = patio.elegir(i, x, y, marca); if (sl) return { elige: sl }
  return patio.toca(i, x, y) ? { abre: i } : null
}
const globo = document.createElement('div'); globo.className = 'globo'; globo.setAttribute('aria-hidden', 'true'); globo.hidden = true; document.body.append(globo)
const muestraGlobo = (b, e) => { if (!b?.elige) { globo.hidden = true; return } const p = por(b.elige); viste(globo, p); globo.innerHTML = '<b></b><span></span>'; $('b', globo).textContent = p.nombre; $('span', globo).textContent = pesos(p.precio); globo.style.translate = `${e.clientX + 18}px ${e.clientY + 14}px`; globo.hidden = false }
addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const [x, y] = punto(e); patio?.puntero(x, -y); const b = blanco(e, true); raiz.style.cursor = b ? 'pointer' : ''; muestraGlobo(b, e) }, { passive: true })
addEventListener('click', e => { const b = blanco(e); if (!b) return; globo.hidden = true; if (b.entra !== undefined) vePatio(b.entra); else if (b.elige) elige(por(b.elige)); else abreFicha(por(actual[LINEAS[b.abre].id])) })

// Letrero de cada patio
const pintaRotulo = id => {
  const s = $('#' + id), p = por(actual[id]), l = deLinea(id)
  viste(s, p); $('h2', s).textContent = p.nombre; $('.texto', s).textContent = p.descripcion; $('.precio', s).textContent = pesos(p.precio); $('[data-lugar]', s).textContent = `${l.indexOf(p) + 1} de ${l.length}`
  $('.agregador', s).dataset.slug = p.slug; ajusta($('.agregador', s)); const f = $('.fav', s); if (f && typeof pintaFav === 'function') pintaFav(f)
  $$('.nicho', s).forEach(b => {
    const si = b.dataset.slug === p.slug; b.setAttribute('aria-pressed', si)
    if (si) { const t = b.parentElement; t.scrollTo({ left: b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2, behavior: quieto ? 'instant' : 'smooth' }) }
  })
}
const elige = p => { if (actual[p.linea] === p.slug) return; actual[p.linea] = p.slug; pintaRotulo(p.linea); patio?.producto(indice(p.linea), p) }
const vecino = (p, d) => { const l = deLinea(p.linea); return l[(l.indexOf(p) + d + l.length) % l.length] }
LINEAS.forEach(l => {
  const s = $('#' + l.id)
  s.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const p = por(actual[l.id])
    if (b.classList.contains('nicho')) elige(por(b.dataset.slug))
    if (b.dataset.ir) elige(vecino(p, Number(b.dataset.ir)))
    if ('ficha' in b.dataset) abreFicha(p)
  })
})

// Ficha: la cámara se acerca y el producto se puede girar. Se abre desde el patio o desde el catálogo.
const giro = $('.giro'); let fp = null, regreso = null, px = 0, jala = false
const ICONO = { 'Cómo se usa': 'gota', Contenido: 'frasco', 'Qué lleva': 'hoja', 'Qué cuidar': 'ojo', Envío: 'envio' }
function pintaFicha() {
  const p = fp, l = deLinea(p.linea); viste(ficha, p); ficha.style.setProperty('--nombre', p.paleta === 'sol' ? '#5b2f00' : 'var(--fondo)')
  $('h2', ficha).textContent = p.nombre; $('[data-desc]', ficha).textContent = p.descripcion; $('[data-precio]', ficha).textContent = pesos(p.precio); $('[data-lugar]', ficha).textContent = `${l.indexOf(p) + 1} de ${l.length}`
  $('.agregador', ficha).dataset.slug = p.slug; ajusta($('.agregador', ficha))
  const filas = [['Cómo se usa', p.uso], ['Contenido', p.contenido], ['Qué lleva', 'Por confirmar'], ['Qué cuidar', 'Por confirmar'], ['Envío', 'Por confirmar']]
  $('dl', ficha).replaceChildren(...filas.map(([a, b]) => {
    const d = document.createElement('div'); d.innerHTML = `<dt><svg class="i" aria-hidden="true"><use href="#i-${ICONO[a]}"/></svg>${a}</dt><dd></dd>`
    $('dd', d).textContent = b; if (b === 'Por confirmar') $('dd', d).className = 'falta'; return d
  }))
}
function abreFicha(p) {
  fp = p; const i = indice(p.linea), lejos = Math.abs(lugar() - 1 - i) > 0.4 || $('#todos').getBoundingClientRect().top <= 0
  if (lejos) { regreso = true; patio?.activar(true); patio?.saltar(i + 1); if (!patio) fotos.forEach((f, k) => f.classList.toggle('ve', k === i + 1)) }
  elige(p); pintaFicha(); ficha.showModal(); $('.panel', ficha).scrollTop = 0; patio?.ficha(true); raiz.classList.add('cerca')
}
ficha.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) { fp = vecino(fp, Number(b.dataset.ir)); elige(fp); pintaFicha() } })
ficha.addEventListener('close', () => { raiz.classList.remove('cerca'); patio?.ficha(false); patio?.soltar(indice(fp.linea)); if (regreso) { regreso = null; patio?.saltar(lugar()) } posicion() })
const fi = () => indice(fp.linea)
giro.addEventListener('pointerdown', e => { jala = true; px = e.clientX; giro.setPointerCapture(e.pointerId); patio?.agarrar(fi()) })
giro.addEventListener('pointermove', e => { if (jala) { patio?.girar(fi(), (e.clientX - px) * 0.011); px = e.clientX } })
const suelta = () => { if (jala) { jala = false; patio?.soltar(fi()) } }
giro.addEventListener('pointerup', suelta); giro.addEventListener('pointercancel', suelta)
giro.addEventListener('keydown', e => { const d = { ArrowLeft: -0.5, ArrowRight: 0.5 }[e.key]; if (d) { e.preventDefault(); patio?.agarrar(fi()); patio?.girar(fi(), d) } })
giro.addEventListener('blur', () => { if (fp) patio?.soltar(fi()) })

// Bolsa: se guarda en el equipo de quien compra.
const LLAVE = 'sumar-bolsa-muestra'; let cosas = new Map()
try { cosas = new Map(JSON.parse(localStorage.getItem(LLAVE) || '[]').filter(([s, n]) => por(s) && n > 0 && n < 100)) } catch {}
const ajusta = e => {
  const n = cosas.get(e.dataset.slug) || 0, p = por(e.dataset.slug), [b, c] = [$('.boton', e), $('.contador', e)]
  const v = $('span', c), antes = Number(v.textContent); b.hidden = n > 0; c.hidden = !n; v.textContent = n
  if (!quieto && n && antes && n !== antes && e.isConnected && !c.closest('[hidden]')) v.animate([{ transform: `translateY(${n > antes ? 70 : -70}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.3,1.5,.6,1)' })
  b.setAttribute('aria-label', 'Agregar ' + p.nombre); $('[data-mas]', c).setAttribute('aria-label', 'Agregar uno más de ' + p.nombre); $('[data-menos]', c).setAttribute('aria-label', 'Quitar uno de ' + p.nombre)
}
const pintaBolsa = () => {
  const n = [...cosas.values()].reduce((a, b) => a + b, 0), sub = [...cosas].reduce((a, [s, c]) => a + por(s).precio * c, 0)
  $('[data-n]').textContent = n; $('[data-bolsa]').setAttribute('aria-label', `Bolsa, ${n} ${n === 1 ? 'producto' : 'productos'}`); $('.vacia').hidden = n > 0; $('.total', bolsa).hidden = !n; $('[data-sub]').textContent = pesos(sub); $('[data-aviso]').textContent = ''
  $('[data-wa]').href = 'https://wa.me/523316160675?text=' + encodeURIComponent('Hola, quiero pedir:\n' + [...cosas].map(([s, c]) => `${c} x ${por(s).nombre}, ${pesos(por(s).precio * c)}`).join('\n') + `\nSubtotal: ${pesos(sub)}`)
  const viejos = new Map($$('.cosas li').map(l => [l.dataset.slug, l]))
  for (const [s, l] of viejos) if (!cosas.has(s)) l.remove()
  for (const [s, c] of cosas) {
    const p = por(s); let li = viejos.get(s)
    if (!li) {
      li = document.createElement('li'); li.dataset.slug = s; viste(li, p)
      li.innerHTML = `<span class="arco"><img alt=""></span><div><h3></h3><p>${D.agregador}<span class="precio"></span></p></div>`
      $('img', li).src = D.fotos[s]; $('h3', li).textContent = p.nombre; $('.agregador', li).dataset.slug = s; $('.cosas').append(li); if (!quieto) li.classList.add('cae')
    }
    $('.precio', li).textContent = pesos(p.precio * c)
  }
  $$('.agregador').forEach(e => e.dataset.slug && ajusta(e))
  try { localStorage.setItem(LLAVE, JSON.stringify([...cosas])) } catch {}
}
// El producto vuela a la bolsa.
function vuela(desde, s) {
  const b = $('[data-bolsa]'); b.classList.remove('salta')
  const llega = () => { void b.offsetWidth; b.classList.add('salta') }
  if (quieto || bolsa.open || ficha.open) return
  const a = desde.getBoundingClientRect(), z = b.getBoundingClientRect(), im = new Image(); im.src = D.fotos[s]; im.alt = ''; im.style.cssText = `position:fixed;z-index:30;left:${a.x + a.width / 2}px;top:${a.y}px;height:7rem;max-width:none;pointer-events:none`
  document.body.append(im); const dx = z.x + z.width / 2 - a.x - a.width / 2, dy = z.y + z.height / 2 - a.y
  im.animate([{ transform: 'translate(-50%,-50%) scale(.7)' }, { transform: `translate(calc(-50% + ${dx * 0.35}px),calc(-50% + ${Math.min(dy, -60) * 0.75 - 40}px)) scale(1) rotate(-14deg)`, offset: 0.45 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.12) rotate(24deg)` }], { duration: 720, easing: 'cubic-bezier(.45,.05,.4,1)' }).finished.finally(() => { im.remove(); llega() })
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mas],[data-menos]'); if (!b) return
  const e2 = b.closest('.agregador'), s = e2.dataset.slug, n = (cosas.get(s) || 0) + ('mas' in b.dataset ? 1 : -1), li = b.closest('.cosas li'), sig = li?.nextElementSibling || li?.previousElementSibling
  n > 0 ? cosas.set(s, Math.min(99, n)) : cosas.delete(s); if ('mas' in b.dataset) vuela(b, s); pintaBolsa()
  $('[data-voz]').textContent = n > 0 ? `${por(s).nombre}: ${n} en la bolsa` : `${por(s).nombre} salió de la bolsa`
  if (li && !li.isConnected) (sig ? $('[data-mas]:not([hidden] *,[hidden])', sig) : $('[data-cierra]', bolsa)).focus()
  else if (b.closest('[hidden]') || b.hidden) (n > 0 ? $('.contador [data-mas]', e2) : $('.boton', e2)).focus()
})
$('[data-bolsa]').onclick = () => bolsa.showModal()
$('[data-pago]').onclick = e => {
  const b = e.currentTarget; if (b.dataset.va) return; b.dataset.va = 1; const t = b.innerHTML; b.setAttribute('aria-busy', 'true'); b.innerHTML = '<span class="gira" aria-hidden="true"></span>Preparando el pago'
  setTimeout(() => { b.innerHTML = '<svg class="i palo" aria-hidden="true"><use href="#i-palomita"/></svg>Listo'; b.removeAttribute('aria-busy'); $('[data-aviso]').textContent = 'Demostración: no se cobra nada. Aquí empezaría el pago con PayPal o tarjeta.' }, quieto ? 0 : 900)
  setTimeout(() => { b.innerHTML = t; delete b.dataset.va }, quieto ? 1500 : 2600)
}
$$('[data-cierra]').forEach(b => { b.onclick = () => b.closest('dialog').close() })
bolsa.addEventListener('click', e => { if (e.target === bolsa) bolsa.close() })
LINEAS.forEach(l => pintaRotulo(l.id)); pintaBolsa()

// Catálogo: busca sin acentos y filtra por línea.
const liso = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), campo = $('.busca input'); let linea = ''
const textos = new Map(prods.map(p => [p.slug, liso(`${p.nombre} ${p.corto} ${p.lineaNombre} ${p.descripcion}`)]))
const filtra = () => {
  const q = liso(campo.value.trim()).split(/\s+/).filter(Boolean); let n = 0
  $$('.pieza').forEach(m => { const si = (!linea || m.dataset.linea === linea) && q.every(w => textos.get(m.dataset.slug).includes(w)); m.hidden = !si; n += si }); $$('.estante').forEach(e => { e.hidden = !$('.pieza:not([hidden])', e) })
  $$('.filtros button').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === linea)); $('.cuantos').textContent = n === 1 ? '1 producto' : n + ' productos'
  if (!n && $('.nada').hidden && !quieto) { const l = $('.busca'); l.classList.remove('tiembla'); void l.offsetWidth; l.classList.add('tiembla') } $('.nada').hidden = n > 0
}
$('.filtros').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { linea = b.dataset.f; filtra() } })
campo.addEventListener('input', filtra); $('[data-limpia]').onclick = () => { linea = ''; campo.value = ''; filtra(); campo.focus() }; filtra()
$('.piezas').addEventListener('click', e => { const v = e.target.closest('.vitrina'); if (v) abreFicha(por(v.closest('.pieza').dataset.slug)) })

// Guardar: el corazón revienta (dis-140). Se recuerda en el equipo.
const LLAVEF = 'sumar-guardados'; let guardados = new Set()
try { guardados = new Set(JSON.parse(localStorage.getItem(LLAVEF) || '[]').filter(por)) } catch {}
const pintaFav = b => { const s = b.dataset.fav || actual[b.closest('.paso')?.id], si = guardados.has(s); b.setAttribute('aria-pressed', si); b.setAttribute('aria-label', (si ? 'Quitar de guardados ' : 'Guardar ') + (por(s)?.nombre ?? '')) }
const pintaFavs = () => $$('.fav').forEach(pintaFav)
document.addEventListener('click', e => {
  const b = e.target.closest('.fav'); if (!b) return; e.stopPropagation()
  const s = b.dataset.fav || actual[b.closest('.paso').id], si = !guardados.has(s); si ? guardados.add(s) : guardados.delete(s)
  try { localStorage.setItem(LLAVEF, JSON.stringify([...guardados])) } catch {}
  pintaFavs(); $('[data-voz]').textContent = `${por(s).nombre} ${si ? 'guardado' : 'quitado de guardados'}`
  if (!si || quieto) return
  b.classList.remove('revienta'); void b.offsetWidth; b.classList.add('revienta')
  for (let k = 0; k < 8; k++) { const c = document.createElement('i'), a = k / 8 * 6.283; c.className = 'chispa'; b.append(c); c.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 26}px,${Math.sin(a) * 26}px) scale(.2)`, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished.then(() => c.remove()) }
}, true)
pintaFavs()

// Tema: claro, oscuro o como el equipo. La escena 3D cambia los muros y la luz; los productos no.
const temas = $('.temas'), tb = $('[data-tema]')
const tema = crearTema((oscuro, eleccion) => {
  patio?.tema(oscuro); tb.setAttribute('aria-label', oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro')
  document.dispatchEvent(new Event('tema')); temas.dataset.v = eleccion; $$('[role=radio]', temas).forEach(r => r.setAttribute('aria-checked', r.dataset.t === eleccion))
})
const centro = b => { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } }
tb.onclick = () => tema.alternar(centro(tb))
temas.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) tema.poner(b.dataset.t, centro(b)) })
temas.addEventListener('keydown', e => {
  const r = $$('[role=radio]', temas), i = r.findIndex(x => x.dataset.t === tema.eleccion()), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return
  e.preventDefault(); const n = r[(i + d + 3) % 3]; n.focus(); tema.poner(n.dataset.t, centro(n))
})
$$('[role=radio]', temas).forEach(r => { r.tabIndex = r.dataset.t === tema.eleccion() ? 0 : -1 }); temas.addEventListener('click', () => $$('[role=radio]', temas).forEach(r => { r.tabIndex = r.dataset.t === tema.eleccion() ? 0 : -1 }))

// Fondos animados: se pausan fuera de la vista o con la pestaña oculta.
topografia($('.azulejos .relieve'), $('.azulejos')); $$('.frascos').forEach(semitono)
const vistos = new Set(), pausa = () => $$('.azulejos,.pie-pagina').forEach(x => x.classList.toggle('quieto', document.hidden || !vistos.has(x)))
const mira = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target)); pausa() })
$$('.azulejos,.pie-pagina').forEach(x => mira.observe(x)); document.addEventListener('visibilitychange', pausa)

// 3D: si el equipo no puede, se quedan las imágenes del mismo patio.
async function arranca() {
  const logo = new Image(); logo.src = $('.marca img').src
  await Promise.all([logo.decode(), document.fonts.load('900 100px "Sansita Swashed"', 'Sumar'), document.fonts.load('900 100px Archivo', 'Sumar'), document.fonts.load('500 20px Archivo', 'Sumar')])
  await new Promise(r => requestAnimationFrame(() => setTimeout(r, 60)))
  try {
    if (!document.createElement('canvas').getContext('webgl2')) return
    patio = crearPatio({ lienzo: $('.escena canvas'), lineas: LINEAS, productos: prods, logo, movil, quieto, oscuro: D.oscuro, noche: tema.modo() === 'oscuro' })
    if (lugar() > 0.2) patio.saltar(lugar())
    await patio.listo
    posicion(); requestAnimationFrame(() => requestAnimationFrame(() => { raiz.classList.add('con3d'); window.patio = patio }))
  } catch (e) { patio = null; console.warn('Sin 3D:', e.message) }
}
arranca()
