import { listarPrincipales } from '@/servicios/catalogo'
import { Patio } from '@/patio/Patio'
import { armarPatio, VERTICAL } from '@/patio/plantilla'
import { NEGOCIO, SITIO } from '@/tienda/datos'
import { pub } from '@/tienda/ruta'

export const revalidate = 300

// Precarga con prioridad alta la imagen fija del patio del tema que se va a ver: es lo más grande de la primera pantalla
// mientras el 3D no se arma. Va aquí y no en layout.tsx: las demás páginas no la usan.
const FIJA = `try{var q=${JSON.stringify(pub('/img/patio/'))}+"quieta-"+(document.documentElement.classList.contains("oscuro")?"noche-":"")+"0",l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";if(matchMedia("${VERTICAL}").matches)l.href=q+"-v.webp";else{l.imageSrcset=q+"-800.webp 800w, "+q+".webp 1600w";l.imageSizes="100vw";l.href=q+".webp"}document.head.appendChild(l)}catch(e){}`

/** Portada «El patio» (muestra D): cinco patios en 3D, uno por línea, y el catálogo al sol. */
export default async function Inicio() {
  const { html, datos } = armarPatio(await listarPrincipales())
  const jsonld = [
    NEGOCIO,
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sumar Herbal', url: SITIO },
  ]
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: FIJA }} />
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
