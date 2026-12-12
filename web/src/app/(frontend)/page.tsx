import Link from 'next/link'
import { listarPrincipales, masVendidos } from '@/servicios/catalogo'
import { FotoProducto } from '@/tienda/componentes/FotoProducto'
import { Lamina } from '@/tienda/componentes/Lamina'
import { TarjetaProducto } from '@/tienda/componentes/TarjetaProducto'
import { NEGOCIO, SITIO } from '@/tienda/datos'
import s from './inicio.module.css'

export const revalidate = 300

export default async function Inicio() {
  const [todos, vendidos] = await Promise.all([listarPrincipales(), masVendidos(4)])
  const foto = (slug: string) => todos.find((p) => p.slug === slug)?.foto ?? null
  const jsonld = [NEGOCIO, { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Sumar Herbal', url: SITIO }]
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonld).replace(/</g, '\\u003c') }} />
      <section className={`contenedor ${s.heroe}`} aria-labelledby="titular">
        <h1 id="titular" className={s.titular}>
          <span className={`${s.parte} ${s.uno}`}>
            Suma <em>salud</em>
          </span>
          <span className={`${s.parte} ${s.dos}`}>a tu vida</span>
        </h1>
        <div className={s.frasco}>
          <Lamina tipo="rama" className={s.lamina} />
          <FotoProducto foto={foto('microdosis-relax')} alt="Frasco de Microdosis Relax de Sumar Herbal" prioridad sizes="(min-width: 900px) 380px, 70vw" estilo={{ position: 'relative' }} />
        </div>
        <div className={s.lado}>
          <p className={s.sub}>Microdosis, tinturas, CBD y aromaterapia hechos en Zapopan para acompañar tu rutina de bienestar.</p>
          <div className={s.cta}>
            <Link href="/catalogo" className="boton boton-primario">Ver catálogo</Link>
            <Link href="/nosotros" className="boton boton-secundario">Conócenos</Link>
          </div>
        </div>
      </section>

      <section className={`contenedor ${s.seccion}`} aria-labelledby="t-lineas">
        <p className="antetitulo">Tres líneas</p>
        <h2 id="t-lineas" className={s.h2}>
          Elige por <em>cómo</em> lo quieres usar
        </h2>
        <div className={s.bento}>
          <Link className={`${s.caja} ${s.grande}`} href="/catalogo?linea=Microdosis" style={{ ['--fondo' as string]: 'var(--fondo-microdosis)', ['--punto' as string]: 'var(--green)' }}>
            <div className={s.texto}>
              <span className="chip">Microdosis</span>
              <h3>Gotas diarias, fórmulas por objetivo</h3>
              <p>Diez gotas después de cada alimento. Descanso, digestión, circulación y más.</p>
              <span className={s.ver}>Ver microdosis</span>
            </div>
            <div className={s.foto}>
              <FotoProducto foto={foto('microdosis-colitis')} alt="" sizes="(min-width: 900px) 320px, 50vw" />
            </div>
          </Link>
          <Link className={s.caja} href="/catalogo?linea=Tinturas" style={{ ['--fondo' as string]: 'var(--fondo-tinturas)', ['--punto' as string]: 'var(--lav)' }}>
            <div className={s.texto}>
              <span className="chip">Tinturas 13+1 y CBD</span>
              <h3>Trece plantas en un gotero</h3>
              <span className={s.ver}>Ver tinturas</span>
            </div>
            <div className={s.foto}>
              <FotoProducto foto={foto('antioxidante-13-1')} alt="" sizes="200px" />
            </div>
          </Link>
          <Link className={s.caja} href="/catalogo?linea=Aromaterapia" style={{ ['--fondo' as string]: 'var(--fondo-aromaterapia)', ['--punto' as string]: 'var(--teal)' }}>
            <div className={s.texto}>
              <span className="chip">Aromaterapia y cuidado personal</span>
              <h3>Roll-on, ungüento y desodorante</h3>
              <span className={s.ver}>Ver aromaterapia</span>
            </div>
            <div className={s.foto}>
              <FotoProducto foto={foto('aromazen-lavanda-cbd')} alt="" sizes="200px" />
            </div>
          </Link>
        </div>
      </section>

      <section className={`contenedor ${s.seccion}`} aria-labelledby="t-vendidos">
        <div className={s.cabezaSeccion}>
          <div>
            <p className="antetitulo">Lo más pedido</p>
            <h2 id="t-vendidos" className={s.h2}>
              Lo que más se <em>lleva</em>
            </h2>
          </div>
          <Link href="/catalogo">Ver todo el catálogo</Link>
        </div>
        <div className={s.rejilla}>
          {vendidos.map((p) => (
            <TarjetaProducto key={p.id} p={p} />
          ))}
        </div>
      </section>

      <section className={`${s.pasosFondo} ${s.seccion}`} aria-labelledby="t-pasos">
        <div className="contenedor">
          <p className="antetitulo">Cómo comprar</p>
          <h2 id="t-pasos" className={s.h2}>
            Tres pasos y <em>listo</em>
          </h2>
          <ol className={s.pasos}>
            <li><span className={s.num}>01</span><h3>Elige</h3><p>Agrega a tu bolsa. Sin cuenta, si así lo prefieres.</p></li>
            <li><span className={s.num}>02</span><h3>Paga seguro</h3><p>Con PayPal, tarjeta, Google Pay o Apple Pay. El total se calcula en nuestro servidor.</p></li>
            <li><span className={s.num}>03</span><h3>Recibe y rastrea</h3><p>Te mandamos el número de guía por correo y puedes seguir tu pedido con tu folio.</p></li>
          </ol>
        </div>
      </section>
    </>
  )
}
