/**
 * Empieza a armar el 3D en cuanto la página terminó de cargar, sin esperar a React ni a que la persona toque algo: baja y se
 * arma en su propio hilo (patio.worker.js). Cuando React llega, puente.ts toma este mismo hilo (window.__adelanto).
 * Con ahorro de datos espera la primera señal. La mete en el HTML scripts/demo-pages.mjs: no puede usar nada de fuera.
 * archivo: el worker; base: dirección donde vive public/; slugs: productos con envase 3D; senal: la persona ya tocó algo.
 */
export function adelanta(archivo, base, slugs, senal) {
  const c = document.querySelector('.escena canvas'), R = document.documentElement, red = navigator.connection
  if (!c || window.__adelanto || (!senal && red && red.saveData) || !c.transferControlToOffscreen || !window.Worker || !window.WebGL2RenderingContext) return
  // El alto se mide una vez y al cambiar la ventana: medirlo en cada desplazamiento obliga a acomodar toda la página.
  const pasos = document.querySelectorAll('.paso')
  let alto = pasos[0].offsetHeight
  const lugar = () => Math.max(0, Math.min(pasos.length, scrollY / alto - 0.17))
  const w = new Worker(archivo), A = (window.__adelanto = { w, avisos: [], mal: false, listo: false })
  const mide = () => ({ ancho: c.clientWidth, alto: c.clientHeight, dpr: devicePixelRatio || 1 }), cambia = () => { alto = pasos[0].offsetHeight; w.postMessage({ medidas: mide() }) }
  let reloj = 0
  const mueve = () => {
    if (!reloj) w.postMessage({ desplaza: true })
    clearTimeout(reloj)
    reloj = setTimeout(() => { reloj = 0; w.postMessage({ desplaza: false }) }, 200)
    w.postMessage({ m: 'ir', a: [lugar()] })
  }
  A.suelta = () => { removeEventListener('scroll', mueve); removeEventListener('resize', cambia); clearTimeout(reloj); w.onmessage = w.onerror = null }
  const falla = () => { A.mal = true; A.suelta(); w.terminate(); R.classList.remove('con3d') }
  w.onerror = falla
  w.onmessage = ({ data: d }) => {
    if (d.error || d.cae) return falla()
    A.avisos.push(d)
    if (d.listo) { A.listo = true; R.classList.add('con3d') }
    if (d.zonas) A.avisos = A.avisos.filter((x) => !x.zonas || x === d)
  }
  const fuera = c.transferControlToOffscreen()
  c.dataset.usado = '1'
  w.postMessage({ crear: { base, slugs, lienzo: fuera, medidas: mide(), opciones: { movil: innerWidth <= 820 || (navigator.hardwareConcurrency || 8) <= 4, quieto: matchMedia('(prefers-reduced-motion:reduce)').matches, noche: R.classList.contains('oscuro'), lugar: lugar() } } }, [fuera])
  addEventListener('scroll', mueve, { passive: true })
  addEventListener('resize', cambia)
}
