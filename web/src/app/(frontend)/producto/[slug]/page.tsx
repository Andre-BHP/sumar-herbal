import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  listarPrincipales,
  listarProductos,
  presentaciones,
  productoPorSlug,
} from '@/servicios/catalogo'
import { paletaDe, vars } from '@/patio/vestir'
import { CompraProducto } from '@/tienda/componentes/CompraProducto'
import { TarjetaProducto } from '@/tienda/componentes/TarjetaProducto'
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
  const todos = await listarPrincipales()
  const otras = await presentaciones(p)
  const mismos = todos.filter(
    (o) => o.id !== p.id && o.disponible && (o.objetivo === p.objetivo || o.linea === p.linea),
  )
  const relacionados = [
    ...mismos,
    ...todos.filter((o) => o.id !== p.id && o.disponible && !mismos.includes(o)),
  ].slice(0, 4)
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

  const pal = paletaDe(p.slug, p.linea)
  const hechos: [string, string, string][] = [
    ['Cómo se usa', p.modoUso || 'Por confirmar', 'gota'],
    ['Contenido', p.presentacion || 'Por confirmar', 'frasco'],
    ['Qué lleva', p.ingredientes || 'Por confirmar', 'hoja'],
    ['Para qué', p.objetivo || 'Por confirmar', 'ojo'],
    ['Envío', 'Se calcula al pagar, según tu estado', 'envio'],
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonld).replace(/</g, '\\u003c') }}
      />
      <div className="contenedor">
        <nav className={s.migas} aria-label="Ruta">
          <Link href="/catalogo">Productos</Link> <span aria-hidden="true">/</span>
          <Link href={`/catalogo?linea=${encodeURIComponent(p.linea)}`}>{p.linea}</Link>{' '}
          <span aria-hidden="true">/</span>
          <span aria-current="page">{p.nombre}</span>
        </nav>
        <article
          className={s.ficha}
          style={{
            ...vars(pal),
            ['--nombre' as string]: pal === 'sol' ? '#5b2f00' : 'var(--fondo)',
          }}
        >
          <CompraProducto p={p} soloFoto />
          <div className={s.info}>
            <h1>{p.nombre}</h1>
            {p.descripcion && <p className={s.desc}>{p.descripcion}</p>}
            {otras.length > 0 && (
              <nav className={s.presentaciones} aria-label="Presentaciones">
                {otras.map((o) => (
                  <Link
                    key={o.id}
                    href={`/producto/${o.slug}`}
                    aria-current={o.id === p.id ? 'page' : undefined}
                    className={o.id === p.id ? s.actual : undefined}
                  >
                    <span>{o.presentacion || o.nombre}</span>
                    <span>{pesos(o.precioCentavos)}</span>
                  </Link>
                ))}
              </nav>
            )}
            <CompraProducto p={p} />
            <dl className="hechos">
              {hechos.map(([a, b, i]) => (
                <div key={a}>
                  <dt>
                    <svg className="i" aria-hidden="true">
                      <use href={`#i-${i}`} />
                    </svg>
                    {a}
                  </dt>
                  <dd className={b === 'Por confirmar' ? 'falta' : undefined}>{b}</dd>
                </div>
              ))}
            </dl>
            <p className="leyenda">
              {LEYENDA} Consulta a tu médico si estás embarazada, en lactancia o tomas medicamentos.
            </p>
          </div>
        </article>
      </div>
      {relacionados.length > 0 && (
        <section className={`contenedor ${s.relacionados}`} aria-labelledby="t-rel">
          <h2 id="t-rel">Combina bien con</h2>
          <div className="estante" style={vars(pal)}>
            {relacionados.map((r) => (
              <TarjetaProducto key={r.id} p={r} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
