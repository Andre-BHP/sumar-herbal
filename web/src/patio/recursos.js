import ENTORNO from './entorno.json'

const FUENTES = [
  ['Sansita Swashed', '/fuentes/sansita-swashed-var.woff2', { weight: '300 900' }],
  ['Archivo Etiqueta', '/fuentes/archivo-var.woff2', { weight: '100 900', stretch: '62% 125%' }],
]
const pide = async (url) => {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r
}
// Lo que el 3D baja además de su código. Se pide todo a la vez y antes de cargar three.js; cada cosa se usa cuando llega.
// base: dirección completa donde vive public/. letras: dónde se registran las letras (la página o el worker).
export function recursos(base, letras) {
  const u = base + ENTORNO.archivo
  const r = {
    logo: pide(base + '/img/patio/logo.webp').then((r) => r.blob()).then(createImageBitmap),
    letras: Promise.all(FUENTES.map(async ([familia, url, rasgos]) => letras.add(await new FontFace(familia, `url(${base + url})`, rasgos).load()))),
    entorno: (typeof DecompressionStream === 'undefined'
      ? pide(u).then((r) => r.arrayBuffer())
      : pide(u + '.gz').then((r) => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    ).then((b) => new Uint32Array(b)),
  }
  for (const p of Object.values(r)) p.catch(() => {}) // quien la espera se entera; aquí solo se evita el aviso doble
  return r
}
