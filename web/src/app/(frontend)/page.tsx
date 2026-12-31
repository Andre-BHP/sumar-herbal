import { configEnvio, listarPrincipales } from '@/servicios/catalogo'
import { Portada } from '@/sol/Portada'
import { NEGOCIO, SITIO } from '@/tienda/datos'

export const revalidate = 300

/** Portada «Impresión de sol»: las cinco líneas impresas con plantas y frascos. La portada 3D quedó guardada en src/patio/Inicio.tsx. */
export default async function Inicio() {
  const [productos, envio] = await Promise.all([listarPrincipales(), configEnvio()])
  const jsonld = [NEGOCIO, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sumar Herbal', url: SITIO }]
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonld).replace(/</g, '\\u003c') }} />
      <Portada productos={productos} envioGratis={envio.gratisDesdeCentavos} />
    </>
  )
}
