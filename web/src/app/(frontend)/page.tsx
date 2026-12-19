import { listarPrincipales } from '@/servicios/catalogo'
import { Patio } from '@/patio/Patio'
import { armarPatio } from '@/patio/plantilla'
import { NEGOCIO, SITIO } from '@/tienda/datos'

export const revalidate = 300

/** Portada «El patio» (muestra D): cinco patios en 3D, uno por línea, y el catálogo al sol. */
export default async function Inicio() {
  const { html, datos } = armarPatio(await listarPrincipales())
  const jsonld = [
    NEGOCIO,
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sumar Herbal', url: SITIO },
  ]
  return (
    <>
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
