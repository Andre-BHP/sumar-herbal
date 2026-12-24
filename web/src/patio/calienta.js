/**
 * La tarjeta de video prepara sus programas (vidrio, grano, sombras) la primera vez que pinta un panel: medio segundo
 * en el que el primer desplazamiento se detenía. Se pinta antes, con la página en reposo, una copia casi transparente
 * y sin fotos ni textos. Queda en window.__caliente para poder quitarla: si sigue ahí cuando React arranca, React no
 * reconoce la página y la pinta de nuevo. Si la señal de la persona la corta a medias, se pone en 0 y Patio.tsx la repite. La usan Patio.tsx y, metida en el HTML, scripts/demo-pages.mjs: no puede usar nada de fuera.
 */
export function calienta() {
  const caja = document.querySelector('#patio-raiz'), rotulo = caja?.querySelector('.paso .rotulo')
  if (!rotulo || window.__caliente) return
  const copia = (window.__caliente = document.createElement('div'))
  copia.className = 'paso activo'
  copia.inert = true
  copia.setAttribute('aria-hidden', 'true')
  copia.style.cssText = (caja.querySelector('.nicho')?.getAttribute('style') ?? '') + ';position:fixed;inset:0;height:100%;margin:0;opacity:.01;pointer-events:none;z-index:1;content-visibility:visible'
  copia.append(rotulo.cloneNode(true))
  const pieza = (caja.querySelector('template')?.content ?? caja).querySelector('.pieza')?.cloneNode(true)
  if (pieza) {
    pieza.style.cssText += ';position:absolute;left:0;top:0;width:12rem;content-visibility:visible'
    copia.append(pieza)
  }
  for (const i of copia.querySelectorAll('img')) {
    for (const a of ['srcset', 'data-src', 'data-srcset', 'loading']) i.removeAttribute(a)
    i.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
  }
  for (const e of copia.querySelectorAll('h2,h4,.texto,.precio,[data-lugar]')) e.textContent = ''
  for (const e of copia.querySelectorAll('[id],[data-slug],[data-fav],[aria-labelledby]')) for (const a of ['id', 'data-slug', 'data-fav', 'aria-labelledby']) e.removeAttribute(a)
  caja.append(copia)
  setTimeout(() => copia.remove(), 1200)
}
