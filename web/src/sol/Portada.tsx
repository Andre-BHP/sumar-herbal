/** Portada «Contraprueba»: papel limpio, las plantas son el color y un tallo baja por toda la página. Servidor puro. */
import Link from '@/tienda/componentes/Enlace'
import type { ProductoVista } from '@/servicios/catalogo'
import { pesos } from '@/tienda/datos'
import { pub } from '@/tienda/ruta'
import { en, Escena, type Lugar } from './Escena'
import { LINEAS_SOL, lineaSol } from './vestir'

// Las trece Microdosis en el papel: x, y, ancho, alto y giro, en 1440 y en 390.
const MURO: Record<string, [number[], number[]]> = {
  'microdosis-hipertension': [[60, 1166, 190, 222, -1.6], [20, 1008, 122, 143, -1.4]],
  'microdosis-diabetes': [[266, 1180, 152, 172, 1.8], [154, 1020, 98, 111, 1.6]],
  'microdosis-colitis': [[434, 1164, 196, 218, -1], [262, 1006, 112, 125, -1]],
  'microdosis-gastritis': [[650, 1176, 170, 182, 1.4], [264, 1228, 108, 116, 1.4]],
  'calculos-biliares': [[838, 1166, 150, 236, -1.4], [152, 1216, 100, 157, -1.4]],
  'depuracion-de-higado': [[1002, 1172, 196, 206, 1.2], [20, 1436, 118, 124, -1.2]],
  'propoleo-natural': [[1212, 1184, 172, 190, -1.6], [266, 1638, 106, 117, 1]],
  'microdosis-artritis': [[60, 1470, 178, 200, 1.4], [272, 1440, 100, 112, -1.4]],
  'microdosis-relax': [[256, 1462, 204, 206, -1.2], [20, 1640, 124, 125, 1.2]],
  'varices-circulacion': [[478, 1474, 190, 196, 1.4], [150, 1432, 110, 113, 1]],
  'vias-respiratorias': [[686, 1462, 166, 216, -1], [20, 1222, 118, 153, 1]],
  'ciclo-menstrual': [[870, 1478, 180, 190, 1.6], [156, 1646, 98, 103, -1.4]],
  revitasex: [[1072, 1462, 290, 196, 0], [172, 1832, 200, 135, 0]],
}
// Un nombre de varias palabras se parte donde no estorba.
const parte = (n: string) => n.replace('Microdosis ', '')
const NUMEROS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte']
const letra = (n: number) => { const t = NUMEROS[n] ?? String(n); return t[0].toUpperCase() + t.slice(1) }
const PASOS: [string, string][] = [['Pagas', 'Tarjeta, Google Pay o PayPal.'], ['Se prepara', 'Te avisamos por correo.'], ['Sale', 'Recibes tu guía.'], ['Lo rastreas', 'Con tu número de pedido.']]
// Cómo leer el frasco: título, texto, y su lugar en cada pantalla.
const LEER: [string, string, Lugar, Lugar][] = [
  ['Qué es', 'Suplemento alimenticio herbal. No es un medicamento.', [60, 5150, 28, 290], [40, 5640, 23, 158]],
  ['Cuál es', 'El nombre de la fórmula, al centro.', [60, 5300, 28, 290], [40, 5760, 23, 150]],
  ['De qué línea', 'Microdosis: se toma en gotitas.', [1080, 5130, 28, 290], [220, 5640, 23, 150]],
  ['Cuánto trae', 'Contenido neto: 30 ml.', [1080, 5300, 28, 290], [220, 5760, 23, 150]],
]
const SENALES: [number, number, number, number][] = [[413, 5170, 622, 5152], [413, 5320, 654, 5212], [1042, 5150, 850, 5283], [1042, 5320, 860, 5368]]

export function Portada({ productos, envio }: { productos: ProductoVista[]; envio: { costoCentavos: number; gratisDesdeCentavos: number | null } }) {
  const de = (id: string) => { const n = LINEAS_SOL.find((l) => l.id === id)!.nombre; return productos.filter((p) => p.linea === n) }
  const rango = (l: ProductoVista[]) => { const c = l.map((p) => p.precioCentavos), a = Math.min(...c), b = Math.max(...c); return { a: pesos(a), b: pesos(b), igual: a === b } }
  const ir = (id: string) => `/catalogo?linea=${encodeURIComponent(LINEAS_SOL.find((l) => l.id === id)!.nombre)}`
  const mic = de('microdosis'), aro = de('aromaterapia'), cbd = de('cbd'), cui = de('cuidado'), tin = de('tinturas')
  const todo = rango(productos)
  // Cada gota es un producto, del color de su línea; primero el objetivo con más productos.
  const objetivos = new Map<string, string[]>()
  for (const p of productos) if (p.objetivo) objetivos.set(p.objetivo, [...(objetivos.get(p.objetivo) ?? []), lineaSol(p.linea)?.id ?? 'aromaterapia'])
  const busca = [...objetivos].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], 'es'))

  const rotulo = (id: string, lista: ProductoVista[], d: Lugar, m: Lugar) => {
    if (!lista.length) return null
    const r = rango(lista), n = LINEAS_SOL.find((l) => l.id === id)!.nombre
    return (
      <Link key={id} id={id} href={ir(id)} className={`p rotulo t-${id}`} style={en(d, m)}>
        <b>{n}</b>{' '}
        <span><span className="ancho">{lista.length} {lista.length === 1 ? 'producto' : 'productos'}, </span>{r.igual ? '' : 'desde '}{r.a}</span>
      </Link>
    )
  }

  return (
    <Escena hoja="pb" className="portada">
      <section aria-labelledby="t-portada">
        <h1 id="t-portada" className="p n" style={en([44, 330, 240], [9, 296, 74])}>Herbolaria <span className="p n" style={en([516, 226, 92], [141, 70, 42])}>de Zapopan</span></h1>
        {rotulo('cuidado', cui, [76, 118, 46, 264], [20, 78, 27, 116])}
        {rotulo('cbd', cbd, [640, 108, 66, 130], [158, 80, 36, 100])}
        {rotulo('tinturas', tin, [960, 150, 52, 260], [264, 236, 30, 126])}
        {rotulo('aromaterapia', aro, [436, 664, 44, 300], [164, 436, 32, 210])}
        {rotulo('microdosis', mic, [800, 672, 62, 340], [20, 640, 38, 200])}
        <p className="p" style={en([372, 812, 20, 246], null)}>De {todo.a} a {todo.b}.{envio.gratisDesdeCentavos != null && <><br />Envío gratis desde {pesos(envio.gratisDesdeCentavos)}.</>}</p>
        <Link className="p btn" href="/catalogo" style={en([624, 804, 19, 232, 56], [20, 756, 18, 350, 56])}>Ver los {productos.length} productos</Link>
      </section>

      {mic.length > 0 && (
        <section aria-labelledby="t-mic" className="l-microdosis">
          <h2 id="t-mic" className="p n t-microdosis" style={en([60, 966, 176], [18, 870, 70])}>Microdosis</h2>
          <p className="p" style={en([984, 980, 21, 200], [22, 946, 17, 330])}>{letra(mic.length)} fórmulas en gotero de 30 ml. De {rango(mic).a} a {rango(mic).b}.</p>
          <ul>
            {mic.filter((p) => MURO[p.slug]).map((p) => {
              const [d, m] = MURO[p.slug]
              return (
                <li key={p.id} className="p copia" style={en([d[0], d[1], 25, d[2]], [m[0], m[1], 19, m[2]], { '--dr': `${d[4]}deg`, '--mr': `${m[4]}deg`, '--da': `calc(${d[3]} * var(--u))`, '--ma': `calc(${m[3]} * var(--u))` })}>
                  <Link href={`/producto/${p.slug}`}>
                    <img src={pub(`/img/sol2/m/${p.slug}.webp`)} alt="" width={d[2]} height={d[3]} loading="lazy" decoding="async" />
                    <span>{parte(p.nombre)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
          <Link className="p btn" href={ir('microdosis')} style={en([984, 1080, 19, 148, 56], [20, 1862, 18, 136, 56])}>Ver las {mic.length}</Link>
        </section>
      )}

      {aro.length > 0 && (
        <section aria-labelledby="t-aro">
          <h2 id="t-aro" className="p n t-aromaterapia" style={en([330, 1858, 150], [16, 2106, 55])}><Link href={ir('aromaterapia')}>Aromaterapia</Link></h2>
          {(['canela', 'lavanda', 'menta', 'romero'] as const).map((n, i) => {
            const p = aro.find((x) => x.slug === `aromazen-${n}-cbd`)
            return p && (
              <Link key={n} href={`/producto/${p.slug}`} className="p rotulo t-aromaterapia" aria-label={`${n[0].toUpperCase() + n.slice(1)} ${pesos(p.precioCentavos)}, ${p.nombre}`} style={en([300 + i * 270, 2268, 34, 200], [236, 2236 + i * 122, 30, 130])}>
                <b>{n[0].toUpperCase() + n.slice(1)}</b> <span>{pesos(p.precioCentavos)}</span>
              </Link>
            )
          })}
        </section>
      )}

      {cbd.length > 0 && (
        <section aria-labelledby="t-cbd">
          <h2 id="t-cbd" className="p n" style={en([56, 2440, 300], [14, 2770, 150])}>CBD</h2>
          <p className="p" style={en([76, 2726, 21, 330], [22, 2910, 17, 150])}>Cannabidiol Full Spectrum en gotero.</p>
          {cbd.map((p, i) => {
            const mg = p.nombre.match(/(\d+)\s*mg/i)?.[1]
            return mg && (
              <Link key={p.id} href={`/producto/${p.slug}`} className="p mg" aria-label={`${mg} mg ${pesos(p.precioCentavos)}, ${p.nombre}`} style={en([450, 2722 + i * 58, 48, 330], [22, 2980 + i * 84, 32, 160])}>
                <span>{mg} mg</span> <span>{pesos(p.precioCentavos)}</span>
              </Link>
            )
          })}
          <Link className="p btn" href={ir('cbd')} style={en([76, 2812, 19, 142, 56], [22, 3170, 18, 130, 56], { '--fondo': 'var(--tinta)', '--encima': 'var(--papel)' })}>Ver CBD</Link>
        </section>
      )}

      {cui.length > 0 && (
        <section aria-labelledby="t-cui" className="l-cuidado">
          <h2 id="t-cui" className="p n t-cuidado" style={en([560, 3010, 84, 400], [130, 3380, 46, 250])}>Cuidado personal</h2>
          <p className="p" style={en([564, 3186, 21, 330], [132, 3476, 17, 230])}>Ungüento, desodorantes, crema y lubricante. De {rango(cui).a} a {rango(cui).b}.</p>
          <Link className="p btn" href={ir('cuidado')} style={en([564, 3270, 19, 136, 56], [132, 3568, 18, 126, 56])}>Ver los {cui.length}</Link>
        </section>
      )}

      {tin.length > 0 && (
        <section aria-labelledby="t-tin" className="l-tinturas">
          <h2 id="t-tin" className="p n t-tinturas" style={en([520, 3590, 200], [150, 3816, 54])}>Tinturas</h2>
          <p className="p" style={en([960, 3800, 21, 260], [196, 3876, 17, 180])}>{letra(tin.length)} fórmulas de 13+1. {[...new Set(tin.map((p) => p.precioCentavos))].sort((a, b) => a - b).map(pesos).join(' y ')}.</p>
          <Link className="p btn" href={ir('tinturas')} style={en([960, 3876, 19, 164, 56], [196, 3960, 18, 150, 56])}>Ver tinturas</Link>
        </section>
      )}

      <section aria-labelledby="t-busca">
        <h2 id="t-busca" className="p n" style={en([60, 4290, 84], [20, 4460, 50])}>¿Qué buscas?</h2>
        <p className="p" style={en([660, 4330, 20, 480], [22, 4520, 17, 340])}>Cada gota es un producto, del color de su línea.</p>
        <ul className="p objetivos" style={en([60, 4410, 21, 1290], [20, 4562, 17, 345])}>
          {busca.map(([o, g]) => (
            <li key={o} data-n={Math.min(g.length, 5)}>
              <Link href={`/catalogo?objetivo=${encodeURIComponent(o)}`} aria-label={`${o}, ${g.length} ${g.length === 1 ? 'producto' : 'productos'}`}>
                {o}
                <span aria-hidden="true">{g.map((l, i) => <i key={i} className={`gota l-${l}`} />)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="t-leer">
        <h2 id="t-leer" className="p n" style={en([60, 4960, 64, 360], [20, 5200, 46, 340])}>Cómo leer <br />el frasco</h2>
        <svg className="senales solo-d" aria-hidden="true" viewBox="0 0 1440 300" style={en([0, 5130, 0, 1440, 300], null)}>
          {SENALES.map(([a, b, c, d]) => <g key={b + a}><path d={`M${a} ${b - 5130}L${c} ${d - 5130}`} /><circle cx={c} cy={d - 5130} r="3.5" /></g>)}
        </svg>
        <dl>
          {LEER.map(([a, b, d, m]) => <div key={a} className="p dato" style={en(d, m)}><dt>{a}</dt><dd>{b}</dd></div>)}
        </dl>
      </section>

      <section aria-labelledby="t-llega">
        <h2 id="t-llega" className="p n" style={en([60, 5530, 64], [76, 5862, 30])}>Cómo llega tu pedido</h2>
        <p className="p f" style={en([840, 5552, 20, 560], null)}>Envío a todo México: {pesos(envio.costoCentavos)}.{envio.gratisDesdeCentavos != null && ` Desde ${pesos(envio.gratisDesdeCentavos)}, gratis.`}</p>
        <ol>
          {PASOS.map(([a, b], i) => (
            <li key={a} className="p dato" style={en([60 + i * 345, 5770, 32, 280], [76, 5914 + i * 62, 24, 300])}>
              <b>{a}</b> <span>{b}{i === 2 && envio.gratisDesdeCentavos != null && <span className="estrecho"> Gratis desde {pesos(envio.gratisDesdeCentavos)}.</span>}</span>
            </li>
          ))}
        </ol>
      </section>
    </Escena>
  )
}
