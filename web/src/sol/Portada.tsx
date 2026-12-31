/** Portada «Impresión de sol»: las cinco líneas en un lienzo de pigmento. Servidor puro; no manda JavaScript propio. */
import Link from 'next/link'
import type { ProductoVista } from '@/servicios/catalogo'
import { pesos } from '@/tienda/datos'
import { pub } from '@/tienda/ruta'
import GEO from './portada.json'
import { frasco, LINEAS_SOL, sol, variables } from './vestir'

type Pieza = { caja: number[]; frasco: [string, number, number, number] }
const G = GEO as unknown as Record<string, Pieza>
// Dónde va cada texto en la lámina de 1440 (nombre: x, y, cuerpo; precio: x, y, ancho) y en la de 390 (nombre: x, y, cuerpo).
const TEXTO: Record<string, { n: number[]; p: number[]; m: number[]; corto: string }> = {
  aromaterapia: { n: [62, 124, 54], p: [392, 506, 104], m: [24, 584, 30], corto: 'Aromazen Lavanda' },
  cbd: { n: [588, 124, 54], p: [584, 388, 96], m: [228, 352, 27], corto: 'Cannabidiol 100 mg' },
  cuidado: { n: [918, 124, 46], p: [1134, 384, 104], m: [22, 358, 24], corto: 'Desodorante roll-on' },
  microdosis: { n: [606, 540, 56], p: [832, 796, 84], m: [24, 122, 27], corto: 'Relax' },
  tinturas: { n: [1146, 540, 48], p: [1314, 776, 104], m: [224, 122, 27], corto: 'Revitali\u00adzador' },
}
const D = { y: 78, w: 1440 }, M = { y: 56, w: 390 }

export function Portada({ productos, envioGratis }: { productos: ProductoVista[]; envioGratis: number | null }) {
  const precios = productos.map((p) => p.precioCentavos)
  return (
    <section className="portada" aria-labelledby="t-portada">
      {/* La mancha más grande de la primera pantalla: se pide junto con la página. */}
      <link rel="preload" as="image" href={pub('/img/sol/aromaterapia-m.webp')} media="(max-width: 759px)" fetchPriority="high" />
      <link rel="preload" as="image" href={pub('/img/sol/aromaterapia.webp')} media="(min-width: 760px)" fetchPriority="high" />
      <div className="lienzo">
        <h1 id="t-portada">
          Herbolaria <br />
          de Zapopan
        </h1>
        {LINEAS_SOL.map((l) => {
          const suyos = productos.filter((p) => p.linea === l.nombre)
          if (!suyos.length) return null
          const d = G[l.id], m = G[`${l.id}-m`], t = TEXTO[l.id], f = frasco(d.frasco[0])!
          const p = suyos.find((x) => x.slug === d.frasco[0])
          const caja = (c: number[], y: number, k: string) => ({ [`--${k}x`]: c[0], [`--${k}y`]: c[1] - y, [`--${k}w`]: c[2] - c[0], [`--${k}h`]: c[3] - c[1] })
          // El archivo del frasco trae aire para su sombra: 5 % a la izquierda, 2 % arriba, 13 % a la derecha y 11 % abajo de su alto.
          const pon = ({ caja: c, frasco: [, x, y, alto] }: Pieza, k: string) => {
            const h = alto * 1.13, w = (h * f.w) / f.h
            return { [`--${k}fx`]: x - (w - alto * 0.18) / 2 - alto * 0.05 - c[0], [`--${k}fy`]: y - alto * 1.02 - c[1], [`--${k}fw`]: w }
          }
          const wd = +pon(d, 'd')['--dfw'], wm = +pon(m, 'm')['--mfw']
          return (
            <Link
              key={l.id}
              id={l.id}
              className={`l-${l.id}`}
              href={`/catalogo?linea=${encodeURIComponent(l.nombre)}`}
              style={variables({
                '--id': sol(l.id), '--im': sol(`${l.id}-m`),
                ...caja(d.caja, D.y, 'd'), ...caja(m.caja, M.y, 'm'), ...pon(d, 'd'), ...pon(m, 'm'),
                '--dnx': t.n[0] - d.caja[0], '--dny': t.n[1] - d.caja[1], '--dnz': t.n[2],
                '--mnx': t.m[0] - m.caja[0], '--mny': t.m[1] - m.caja[1], '--mnz': t.m[2],
                '--px': t.p[0] - d.caja[0], '--py': t.p[1] - d.caja[1], '--pw': t.p[2],
              })}
            >
              <i className="mancha" />
              <span className="rotulo">
                <span className="nombre">{l.nombre}</span>{' '}
                <span className="cuantos">{suyos.length} {suyos.length === 1 ? 'producto' : 'productos'}</span>{' '}
                <span className="desde">desde {pesos(Math.min(...suyos.map((x) => x.precioCentavos)))}</span>
              </span>{' '}
              <img src={f.src} srcSet={f.srcSet} sizes={`(max-width: 759px) ${((wm / M.w) * 100).toFixed(1)}vw, ${((wd / D.w) * 100).toFixed(1)}vw`} alt="" width={f.w} height={f.h} decoding="async" />
              {p && (
                <span className="muestra">
                  <span>{t.corto}</span>{' '}
                  <b>{pesos(p.precioCentavos)}</b>
                </span>
              )}
            </Link>
          )
        })}
      </div>
      <div className="entra">
        <Link className="boton" href="/catalogo">
          Ver los {productos.length} productos
        </Link>
        <p>
          De {pesos(Math.min(...precios))} a {pesos(Math.max(...precios))}.
          {envioGratis != null && <> <br />Envío gratis desde {pesos(envioGratis)}.</>}
        </p>
      </div>
    </section>
  )
}
