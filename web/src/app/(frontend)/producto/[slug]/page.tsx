import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  listarPrincipales,
  listarProductos,
  presentaciones,
  productoPorSlug,
} from '@/servicios/catalogo'
import { hermanosDe } from '@/sol/hermanos'
import { Lamina } from '@/sol/Lamina'
import { netoDe, tinte, variables } from '@/sol/vestir'
import { CompraProducto } from '@/tienda/componentes/CompraProducto'
import { LEYENDA, pesos, SITIO } from '@/tienda/datos'
import s from './producto.module.css'

export const revalidate = 300
export const dynamicParams = true

export async function generateStaticParams() {
  try {
    return (await listarProductos()).map((p) => ({ slug: p.slug }))
  } catch {
    return []
  }
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await productoPorSlug((await params).slug)
  if (!p) return { title: 'Producto no encontrado', robots: { index: false } }
  return {
    title: p.nombre,
    description:
      `${p.descripcion || p.nombre} Compra en línea en Sumar Herbal, Zapopan. Envío a todo México.`.slice(
        0,
        160,
      ),
    alternates: { canonical: `/producto/${p.slug}` },
    openGraph: { images: p.foto ? [p.foto.grande || p.foto.url] : undefined },
  }
}

export default async function PaginaProducto({ params }: Props) {
  const { slug } = await params
  const p = await productoPorSlug(slug)
  if (!p) notFound()
  const { titulo, lista } = hermanosDe(p, await listarPrincipales())
  const otras = await presentaciones(p)
  const imagen = p.foto ? new URL(p.foto.grande || p.foto.url, SITIO).toString() : undefined
  const jsonld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nombre,
    description: p.descripcion,
    image: imagen,
    sku: p.slug,
    category: p.linea,
    brand: { '@type': 'Brand', name: 'Sumar Herbal' },
    offers: {
      '@type': 'Offer',
      url: `${SITIO}/producto/${p.slug}`,
      priceCurrency: 'MXN',
      price: (p.precioCentavos / 100).toFixed(2),
      availability: p.disponible ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': `${SITIO}/#negocio` },
    },
  }

  // La palabra más larga manda en el tamaño del título: ninguna se corta.
  const largo = Math.max(...p.nombre.split(/\s+/).map((x) => x.length))
  // Solo se enseña lo que se sabe: un dato sin capturar en el panel no deja renglón vacío ni aviso.
  const hechos = [
    ['Cómo se usa', p.modoUso],
    ['Contenido', p.presentacion || netoDe(p.slug)],
    ['Qué lleva', p.ingredientes],
    ['Para qué', p.objetivo],
    ['Envío', 'Se calcula al pagar, según tu estado'],
  ].filter(([, dato]) => dato)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonld).replace(/</g, '\\u003c') }}
      />
      <article className={`${s.ficha} ${tinte(p.linea)}`} style={variables({ '--largo': largo, '--letras': p.nombre.length })}>
        <div className={s.foto} id={`foto-${p.slug}`}>
          <Lamina p={p} mancha="ficha" manchaM="ficha-m" alt={p.nombre + (p.presentacion ? `, ${p.presentacion}` : '')} sizes="(max-width: 899px) 44vw, 24vw" />
        </div>
        <div className={s.info}>
          <nav className={s.migas} aria-label="Ruta">
            <Link href="/catalogo">Productos</Link> <span aria-hidden="true">/</span>
            <Link href={`/catalogo?linea=${encodeURIComponent(p.linea)}`}>{p.linea}</Link>
          </nav>
          <h1>{p.nombre}</h1>
          {p.descripcion && <p className={s.desc}>{p.descripcion}</p>}
          {otras.length > 0 && (
            <nav className={s.presentaciones} aria-label="Presentaciones">
              {otras.map((o) => (
                <Link key={o.id} href={`/producto/${o.slug}`} aria-current={o.id === p.id ? 'page' : undefined}>
                  {o.presentacion || o.nombre}, {pesos(o.precioCentavos)}
                </Link>
              ))}
            </nav>
          )}
          <CompraProducto p={p} />
          <dl className={s.datos}>
            {hechos.map(([a, b]) => (
              <div key={a}>
                <dt>{a}.</dt> <dd>{b}</dd>
              </div>
            ))}
          </dl>
          <p className="leyenda">
            {LEYENDA} Consulta a tu médico si estás embarazada, en lactancia o tomas medicamentos.
          </p>
        </div>
      </article>
      {lista.length > 0 && (
        <section className={`contenedor ${s.hermanos}`} aria-labelledby="t-rel">
          <h2 id="t-rel">{titulo}</h2>
          <ul>
            {lista.map((r, i) => (
              <li key={r.id}>
                <Link href={`/producto/${r.slug}`} className={tinte(r.linea)}>
                  <Lamina p={r} mancha={`tarjeta-${(i + 1) % 6}`} lugar={i + 1} sizes="(max-width: 640px) 12vw, 7rem" />
                  <span>{r.nombre}</span>
                  <b className="precio">{pesos(r.precioCentavos)}</b>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
