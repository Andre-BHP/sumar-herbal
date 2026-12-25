import { apunta, modo } from './modo.js'

/**
 * Empieza a armar el 3D en cuanto la página terminó de cargar, sin esperar a React ni a que la persona toque algo: baja y se
 * arma en su propio hilo (patio.worker.js). Cuando React llega, puente.ts toma este mismo hilo (window.__adelanto).
 * Con ahorro de datos espera la primera señal. En celular se ven las imágenes; el 3D se arma oculto con la página en calma y solo
 * aparece si pasa la prueba (modo.js). La mete en el HTML scripts/demo-pages.mjs, junto con modo y apunta: no puede usar nada más.
 * archivo: el worker; base: dirección donde vive public/; slugs: productos con envase 3D; senal: la persona ya tocó algo;
 * version: la de la escena (version3d.mjs).
 */
export function adelanta(archivo, base, slugs, senal, version) {
  const c = document.querySelector('.escena canvas'), R = document.documentElement, red = navigator.connection
  if (!c || window.__adelanto || !c.transferControlToOffscreen || !window.Worker || !window.WebGL2RenderingContext) return
  const m = modo(version)
  // En celular, si la persona ya empezó a moverse, lo decide Patio.tsx cuando haya calma.
  if (!m.abre || (m.celular ? senal : !senal && red && red.saveData)) return
  const empieza = () => {
    if (window.__adelanto || (m.celular && (window.__senal || document.hidden))) return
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
    A.suelta = () => { removeEventListener('scroll', mueve); removeEventListener('resize', cambia); clearTimeout(reloj); reloj = 0; w.onmessage = w.onerror = null }
    const falla = () => { A.mal = true; A.suelta(); w.terminate(); R.classList.remove('con3d') }
    // En celular el fundido espera a que la persona deje de desplazar.
    const aparece = () => {
      if (A.mal || window.__adelanto !== A) return
      if (m.celular && reloj) return setTimeout(aparece, 250)
      performance.mark('sumar:3d')
      R.classList.add('con3d')
    }
    w.onerror = falla
    w.onmessage = ({ data: d }) => {
      if (d.cae === 'lento') apunta(version, 'no')
      if (d.error || d.cae) return falla()
      if (d.nivel && !m.forzado) apunta(version, '1')
      if (d.prueba) apunta(version, d.prueba.p95 <= 20 ? 'si' : 'no', d.prueba.p95)
      A.avisos.push(d)
      if (d.listo) { A.listo = true; aparece() }
      if (d.zonas) A.avisos = A.avisos.filter((x) => !x.zonas || x === d)
    }
    const fuera = c.transferControlToOffscreen()
    c.dataset.usado = '1'
    w.postMessage({ crear: { base, slugs, lienzo: fuera, medidas: mide(), opciones: { movil: m.celular || innerWidth <= 820 || (navigator.hardwareConcurrency || 8) <= 4, quieto: matchMedia('(prefers-reduced-motion:reduce)').matches, noche: R.classList.contains('oscuro'), lugar: lugar(), celular: m.celular, prueba: m.prueba, forzado: m.forzado, nivel: m.nivel } } }, [fuera])
    addEventListener('scroll', mueve, { passive: true })
    addEventListener('resize', cambia)
  }
  // La primera vez se arma con más calma: la tarjeta de video es la misma que mueve la página, y si la persona ya va a desplazar, estorba.
  if (m.celular) setTimeout(empieza, m.prueba ? 2500 : 600)
  else empieza()
}
