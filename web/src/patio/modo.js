/**
 * Qué se ve en la portada: las imágenes quietas del patio o el 3D.
 * - Computadora: el 3D, como siempre.
 * - Celular y tableta: siempre arrancan con las imágenes. El 3D entra solo si pasa una prueba corta y oculta con la escena de
 *   verdad (escena.js, probar) o si la persona lo pide con el botón «Ver en 3D», que manda sobre la prueba.
 * - Con conexión lenta, ahorro de datos, poca memoria o movimiento reducido ni se baja: solo con el botón. Se decide por lo que el
 *   navegador dice y la prueba demuestra, nunca por marca o modelo.
 *   Un navegador recién abierto supone 1.6 Mb/s con 10 % de ruido (1.45 a 1.75): el corte de 1.4 queda fuera de ese azar.
 * El resultado se recuerda en el teléfono 7 días y se olvida si cambia la escena (version3d.mjs). Lo elegido con el botón no caduca.
 * Las dos funciones se meten tal cual en el HTML (scripts/demo-pages.mjs): no pueden usar nada de fuera.
 */
export function modo(version) {
  // La medida es de la pantalla, no de la ventana: una ventana angosta en una computadora no es un celular.
  const celular = matchMedia('(pointer:coarse),(max-device-width:820px)').matches
  const m = { celular, abre: true, prueba: false, nivel: 0, forzado: false }
  if (!celular) return m
  let elegido = null, r = null
  try {
    elegido = localStorage.getItem('sumar-vista')
    r = JSON.parse(localStorage.getItem('sumar-3d') || 'null')
  } catch {}
  const red = navigator.connection || {}, corto = red.saveData || /[23]g/.test(red.effectiveType || '') || red.downlink < 1.4 || navigator.deviceMemory <= 2 || matchMedia('(prefers-reduced-motion:reduce)').matches
  const vale = r && r.v === version && Date.now() - r.t < 7 * 864e5
  if (vale && r.r === '1') m.nivel = 1
  if (elegido === '3d') m.forzado = true
  else if (elegido === 'ligero' || corto) m.abre = false
  else if (vale) m.abre = r.r !== 'no'
  else m.prueba = true
  return m
}

/** Recuerda cómo le fue a este teléfono: «si» (3D completo), «1» (3D reducido) o «no» (imágenes). p: milisegundos por cuadro (percentil 95). */
export function apunta(version, r, p) {
  try {
    const antes = JSON.parse(localStorage.getItem('sumar-3d') || 'null')
    localStorage.setItem('sumar-3d', JSON.stringify({ v: version, t: Date.now(), r, p: p || (antes && antes.v === version && antes.p) || 0 }))
  } catch {}
}
