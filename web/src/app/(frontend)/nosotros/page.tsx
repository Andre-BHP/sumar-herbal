import type { Metadata } from 'next'
import Link from 'next/link'
import { listarProductos } from '@/servicios/catalogo'
import { FotoProducto } from '@/tienda/componentes/FotoProducto'
import { Lamina } from '@/tienda/componentes/Lamina'
import { INSTAGRAM, NEGOCIO, whatsapp } from '@/tienda/datos'
import s from './nosotros.module.css'

export const revalidate = 3600
export const metadata: Metadata = {
  title: 'Nosotros y dónde encontrarnos',
  description: 'Sumar Herbal nace en Zapopan, Jalisco. Conoce nuestra historia y dónde comprar nuestros productos naturistas.',
  alternates: { canonical: '/nosotros' },
}

export default async function Nosotros() {
  const foto = (await listarProductos()).find((p) => p.slug === 'revitalizador-13-1')?.foto ?? null
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(NEGOCIO).replace(/</g, '\\u003c') }} />
      <section className={`contenedor ${s.historia}`}>
        <div className={s.texto}>
          <p className="antetitulo">Nosotros</p>
          <h1>
            Hecho en casa, en <em>Zapopan</em>
          </h1>
          <p>
            Sumar Herbal nace en Zapopan, Jalisco, de la mano de Susana Pérez Marín y de su gusto por las plantas. Lo que empezó como fórmulas para la familia hoy son microdosis,
            tinturas, extractos de CBD, aromaterapia y productos de cuidado personal.
          </p>
          <p>Preparamos cada frasco en lotes pequeños, con plantas seleccionadas y etiquetas claras. Creemos en el bienestar como un hábito: algo que se suma, día con día, a tu rutina.</p>
          <Link href="/catalogo" className="boton boton-primario">
            Ver catálogo
          </Link>
        </div>
        <div className={s.escena}>
          <Lamina tipo="flor" className={s.lamina} />
          <FotoProducto foto={foto} alt="Frasco de Revitalizador 13+1" sizes="(min-width: 900px) 360px, 70vw" estilo={{ position: 'relative', maxWidth: 340, marginInline: 'auto' }} />
        </div>
      </section>
      <section className={`contenedor ${s.donde}`} id="donde" aria-labelledby="t-donde">
        <h2 id="t-donde">
          Dónde <em>encontrarnos</em>
        </h2>
        <div className={s.tarjetas}>
          <div>
            <h3>En línea</h3>
            <p>Compra aquí con envío a todo México. Pagas con PayPal, tarjeta, Google Pay o Apple Pay.</p>
          </div>
          <div>
            <h3>Bazares y ferias</h3>
            <p>
              Participamos en bazares de Guadalajara y Zapopan. Anunciamos las fechas en{' '}
              <a href={INSTAGRAM} target="_blank" rel="noopener">
                Instagram
              </a>
              .
            </p>
          </div>
          <div>
            <h3>Entregas en Zapopan</h3>
            <p>
              ¿Estás cerca? Escríbenos y acordamos un punto de entrega.{' '}
              <a href={whatsapp('Hola, quiero acordar una entrega en Zapopan.')} target="_blank" rel="noopener">
                WhatsApp 33 1616 0675
              </a>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
