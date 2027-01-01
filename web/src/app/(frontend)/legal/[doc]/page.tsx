import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { DOCS } from './documentos'

export const dynamicParams = false
export const generateStaticParams = () => Object.keys(DOCS).map((doc) => ({ doc }))

type Props = { params: Promise<{ doc: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { doc } = await params
  const d = DOCS[doc]
  return d ? { title: `${d.titulo} ${d.palabra}`, description: d.descripcion, alternates: { canonical: `/legal/${doc}` } } : {}
}

export default async function Legal({ params }: Props) {
  const d = DOCS[(await params).doc]
  if (!d) notFound()
  return (
    <article className="legal">
      <h1 className="n">
        {d.titulo} {d.palabra}
      </h1>
      <div>
      {d.secciones.map((sec) => (
        <section key={sec.t}>
          <h2>{sec.t}</h2>
          {sec.p.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      ))}
      <nav className="salidas" aria-label="Otros documentos">
        <Link href="/legal/privacidad">Aviso de privacidad</Link>
        <Link href="/legal/terminos">Términos y condiciones</Link>
        <Link href="/legal/envios">Envíos y devoluciones</Link>
      </nav>
      </div>
    </article>
  )
}
