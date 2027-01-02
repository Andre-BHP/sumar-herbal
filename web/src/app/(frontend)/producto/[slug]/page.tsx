import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  configEnvio,
  listarPrincipales,
  listarProductos,
  presentaciones,
  productoPorSlug,
} from '@/servicios/catalogo'
import { Giro } from '@/giro/Giro'
import { en } from '@/sol/Escena'
import { dichoEnEtiqueta, hayGiro, medida } from '@/sol/etiqueta'
import { hermanosDe } from '@/sol/hermanos'
import HOJAS from '@/sol/hojas.json'
import { hayImpresion, Impresion } from '@/sol/Impresion'
import { frasco, LINEAS_SOL, tinte, variables } from '@/sol/vestir'
import { CompraProducto } from '@/tienda/componentes/CompraProducto'
import Enlace from '@/tienda/componentes/Enlace'
import { LEYENDA, pesos, SITIO } from '@/tienda/datos'
import { pub } from '@/tienda/ruta'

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

  const envio = await configEnvio()
  const propia = hayGiro(p.slug) && hayImpresion(p.slug, p.foto?.chica)
  const casa = LINEAS_SOL.find((l) => l.nombre === p.linea)?.inicial ?? 'microdosis-relax'
  const hoja = propia ? p.slug : casa
  const [color, letra] = (HOJAS as unknown as Record<string, [string, string]>)[hoja]
  const [, antes, nombre] = p.nombre.match(/^(Microdosis|Aromazen|Cannabidiol)? ?(.+)$/i)!
  const u = (k: string) => `url("${pub(`/img/sol2/h/${hoja}-${k}.webp`)}")`
  const neto = p.presentacion || medida(p.slug)
  const dice = propia ? dichoEnEtiqueta(p.slug) : ''
  const retrato = frasco(p.slug, p.foto?.chica)
  const gotas = cuantasGotas(p.modoUso)
  const falta = envio.gratisDesdeCentavos

  return (
    <div className="escena producto" style={variables({ '--c': color, '--letra-hoja': letra, '--hm': u('m'), '--he': u('e') })}>
      <style>{`:root{--pie:${letra === '#120e18' ? `color-mix(in srgb, ${color} 88%, #fff)` : color};--pie-letra:${letra}${letra === '#120e18' ? ';--pie-planta:#f0d48a' : ''}}`}</style>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonld).replace(/</g, '\\u003c') }}
      />
      <article>
        <header className="hoja lamina-producto" style={variables({ '--alto-d': 890, '--alto-m': 862 })}>
          <i className="pigmento" aria-hidden="true" />
          <nav className="p migas" aria-label="Ruta" style={en([60, 112, 18], null)}>
            <Link href="/catalogo">Productos</Link> <span aria-hidden="true">/</span>{' '}
            <Link href={`/catalogo?linea=${encodeURIComponent(p.linea)}`}>{p.linea}</Link>
          </nav>
          <h1 className="p" style={en([46, antes ? 166 : 190, 0, 830], [14, 70, 0, 366])}>
            {antes && <span className="n antes">{antes}</span>}{' '}
            <span className="n" style={variables({ '--dz': cabe(nombre, 800, antes ? 290 : 340, 290), '--mz': cabe(nombre, 356, antes ? 92 : 122, 112) })}>{nombre.split(/(\S+-\S+)/).map((t, i) => (i % 2 ? <span key={i} className="junto">{t}</span> : t))}</span>
          </h1>
          {propia && !p.disponible && p.ventaEnLinea && retrato ? (
            <span className="p huella-sola" role="img" aria-label={`Huella del frasco de ${p.nombre}: agotado`} style={{ ...en([830, 110, 0, 480, 690], [75, 215, 0, 240, 440]), ...variables({ '--fr': `url("${retrato.src}")` }) }} />
          ) : propia ? (
            <Giro slug={p.slug} nombre={p.nombre} color={color} alt={`${p.nombre}${neto ? `, ${neto}` : ''}`} style={en([640, 60, 0, 800, 800], [0, 186, 0, 390, 500])} />
          ) : (
            p.foto && <img className="p foto-suelta" src={p.foto.grande || p.foto.url} alt={p.nombre} style={en([860, 130, 0, 460, 690], [85, 220, 0, 220, 440])} />
          )}
          {p.descripcion && <p className="p" style={en([62, 548, 22, 440], null)}>{p.descripcion}</p>}
          <CompraProducto p={p} style={en([58, 650, 0, 560], [18, 688, 0, 356])} />
        </header>

        <section className="de-cerca" aria-labelledby="t-etiqueta">
          <div>
            {p.descripcion && <p className="solo-m grande">{p.descripcion}</p>}
            {otras.length > 0 && (
              <nav className="presentaciones" aria-label="Presentaciones">
                {otras.map((o) => (
                  <Enlace key={o.id} href={`/producto/${o.slug}`} aria-current={o.id === p.id ? 'page' : undefined}>
                    {o.presentacion || o.nombre}, {pesos(o.precioCentavos)}
                  </Enlace>
                ))}
              </nav>
            )}
            {dice && <><h2 id="t-etiqueta" className="n">La etiqueta, de cerca</h2><p>{dice}</p></>}
          </div>
          {dice && <img src={pub(`/img/sol2/e/${p.slug}.webp`)} alt="" width={874} height={621} loading="lazy" decoding="async" />}
        </section>

        {p.modoUso && (
          <section className="uso" aria-labelledby="t-uso">
            <i className="pigmento" aria-hidden="true" />
            <h2 id="t-uso" className="n">Cómo se usa</h2>
            <p className="n" style={variables({ '--dz': Math.min(132, cabe(p.modoUso, 980, 260, 132)), '--mz': cabe(p.modoUso, 350, 300, 64) })}>{p.modoUso}</p>
            {gotas && (
              <div className="gotas" data-muchas={gotas[1] > 10 || undefined} aria-hidden="true">
                {Array.from({ length: gotas[1] }, (_, i) => <i key={i} data-quiza={i >= gotas[0] || undefined} style={variables({ '--i': i / (gotas[1] - 1) })} />)}
              </div>
            )}
          </section>
        )}

        <div className="saber">
          {neto && (
            <section className="contenido" aria-labelledby="t-cont">
              <h2 id="t-cont" className="n" style={variables({ '--dz': cabe(neto, 400, 220, 150), '--mz': cabe(neto, 350, 150, 88) })}>{neto}</h2>
              <p>Contenido neto{propia && !p.presentacion ? ', según la etiqueta' : ''}.</p>
              {retrato && (
                <span className="sombra" aria-hidden="true">
                  <i style={variables({ '--fr': `url("${retrato.src}")`, '--r': `${retrato.w} / ${retrato.h}` })} />
                  <img src={retrato.src} srcSet={retrato.srcSet} sizes="(min-width: 56.25rem) 14rem, 6.3rem" width={retrato.w} height={retrato.h} alt="" loading="lazy" decoding="async" />
                </span>
              )}
            </section>
          )}
          <section className="cuidar" aria-labelledby="t-cuidar">
            {p.ingredientes && <><h2 className="n">Qué lleva</h2><p>{p.ingredientes}</p></>}
            <h2 id="t-cuidar" className="n">Qué cuidar</h2>
            <p>{LEYENDA}</p>
            <p>Consulta a tu médico si estás embarazada, en lactancia o tomas medicamentos.</p>
          </section>
          <section className="envio" aria-labelledby="t-envio">
            <h2 id="t-envio" className="n">Envío</h2>
            <p>
              <b>{pesos(envio.costoCentavos)} a todo México.</b>
              {falta != null && ` Gratis desde ${pesos(falta)}${p.ventaEnLinea && p.disponible && p.precioCentavos < falta ? `: con este producto llevas ${pesos(p.precioCentavos)}` : ''}.`}
            </p>
            <p>Te avisamos por correo cuando se prepara y cuando sale, con tu guía.</p>
          </section>
        </div>
      </article>
      {lista.length > 0 && (
        <section className="retazos" aria-labelledby="t-rel">
          <h2 id="t-rel" className="n">{titulo}</h2>
          <ul>
            {lista.map((r) => (
              <li key={r.id} className={tinte(r.linea)}>
                <Enlace href={`/producto/${r.slug}`}>
                  <Impresion slug={r.slug} foto={r.foto} sizes="(min-width: 56.25rem) 20vw, 43vw" />
                  <b className="n">{r.nombre}</b>
                  <span>{pesos(r.precioCentavos)}</span>
                </Enlace>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** El tamaño de letra más grande con el que un texto cabe en ese hueco sin partir palabras. */
function cabe(t: string, ancho: number, alto: number, tope: number) {
  for (let z = tope; z > 14; z -= 2) {
    const tira = Math.floor(ancho / (z * 0.52))
    let n = 1, x = 0, bien = true
    for (const w of t.split(' ')) {
      if (w.length > tira) { bien = false; break }
      if (x && x + 1 + w.length > tira) { n++; x = w.length } else x += (x ? 1 : 0) + w.length
    }
    if (bien && n * z * 0.92 <= alto) return z
  }
  return 14
}
/** «10 gotitas», «5 a 10 gotitas»: cuántas se dibujan y cuántas de ellas son el máximo. */
function cuantasGotas(t: string): [number, number] | null {
  const m = t.match(/(\d+)(?: a (\d+))? got/)
  if (!m) return null
  const a = Number(m[1]), b = Number(m[2] ?? m[1])
  return b > 1 && b <= 20 ? [a, b] : null
}
