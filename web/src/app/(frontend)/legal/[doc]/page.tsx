import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { DOCS } from './documentos'
import s from './legal.module.css'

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
    <article className={`contenedor ${s.texto}`}>
      <p className="antetitulo">Información legal</p>
      <h1>
        {d.titulo} <em>{d.palabra}</em>
      </h1>
      {d.secciones.map((sec) => (
        <section key={sec.t}>
          <h2>{sec.t}</h2>
          {sec.p.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      ))}
      <nav className={s.otros} aria-label="Otros documentos">
        <Link href="/legal/privacidad">Aviso de privacidad</Link>
        <Link href="/legal/terminos">Términos y condiciones</Link>
        <Link href="/legal/envios">Envíos y devoluciones</Link>
      </nav>
    </article>
  )
}
