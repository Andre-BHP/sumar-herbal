import { listarPrincipales } from '@/servicios/catalogo'
import { Patio } from './Patio'
import { armarPatio, VERTICAL } from './plantilla'
import { NEGOCIO, SITIO } from '@/tienda/datos'
import { pub } from '@/tienda/ruta'

// Precarga con prioridad alta la imagen fija del patio del tema que se va a ver: es lo más grande de la primera pantalla
// mientras el 3D no se arma. Va aquí y no en layout.tsx: las demás páginas no la usan.
const FIJA = `try{var q=${JSON.stringify(pub('/img/patio/'))}+"quieta-"+(document.documentElement.classList.contains("oscuro")?"noche-":"")+"0",l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";if(matchMedia("${VERTICAL}").matches)l.href=q+"-v.webp";else{l.imageSrcset=q+"-800.webp 800w, "+q+".webp 1600w";l.imageSizes="100vw";l.href=q+".webp"}document.head.appendChild(l)}catch(e){}`

// En celular lo que va debajo de la primera pantalla se pinta por pasos (clases p0 a p19 en <html>, reglas al final de patio.css).
// Pintado de golpe, la tarjeta de video preparaba unos 39 programas de dibujo juntos y la primera visita se detenía medio segundo al
// desplazar. Cada paso espera a que se vea el anterior; al terminar no queda ninguna clase. Con #ancla no se usa: se va directo.
const PASOS = 20
const POR_PASOS = `try{if(!location.hash&&matchMedia("(pointer:coarse),(max-device-width:820px)").matches)(function(){var c=document.documentElement.classList,i=0,n;for(n=0;n<${PASOS};n++)c.add("p"+n);function k(n,f){n?requestAnimationFrame(function(){k(n-1,f)}):f()}function s(){c.remove("p"+i++);i<${PASOS}&&k(4,s)}k(2,s)})()}catch(e){}`

/**
 * Portada «El patio» (muestra D): cinco patios en 3D, uno por línea, y el catálogo al sol.
 * Guardada: hoy ninguna ruta la usa. Para volver a verla hacen falta esta página y sus dos hojas, src/patio/patio.css y src/patio/globales.css.
 */
export async function InicioPatio() {
  const { html, datos } = armarPatio(await listarPrincipales())
  const jsonld = [
    NEGOCIO,
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sumar Herbal', url: SITIO },
  ]
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: FIJA }} />
      <script dangerouslySetInnerHTML={{ __html: POR_PASOS }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonld).replace(/</g, '\\u003c') }}
      />
      <Patio datos={datos}>
        <div className="patio" dangerouslySetInnerHTML={{ __html: html }} />
        <div className="oculto" role="status" data-voz />
      </Patio>
    </>
  )
}
