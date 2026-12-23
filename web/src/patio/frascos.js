// Frascos 3D y etiquetas redibujadas a partir de las fotos reales.
import * as T from 'three'
import { lienzoNuevo } from './plantas.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const torno = (pts, n = 72) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n)
const arco = (cx, cy, r, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] })
const P = Math.PI

function estriada(r, h, n = 48, hondo = 0.035) {
  const g = new T.CylinderGeometry(r, r, h, n * 6, 1, true), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - hondo * Math.pow(Math.abs(Math.sin(a * n / 2)), 0.6)
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k)
  }
  g.computeVertexNormals(); return g
}


// Texturas de superficie hechas en canvas (una vez): piel de naranja del plástico inyectado, grano del papel
// y huellas en el vidrio. Dan los brillos irregulares que separan un objeto real de uno de computadora.
const lienzo = (n, pinta) => { const c = lienzoNuevo(), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = n; pinta(x, n); return x.getImageData(0, 0, n, n).data }
const azar = s => () => (s = (s * 16807) % 2147483647) / 2147483647
function normalDe(a, n, fuerza) {
  const o = new Uint8Array(n * n * 4), h = (x, y) => a[(((y + n) % n) * n + ((x + n) % n)) * 4] / 255
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * fuerza, dy = (h(x, y + 1) - h(x, y - 1)) * fuerza, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4
    o[i] = (-dx / l * 0.5 + 0.5) * 255; o[i + 1] = (dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255
  }
  return o
}
// Textura de datos con repetición; nace de un punto y crece cuando su dibujo está listo (superficies()).
export const datosTex = (r, v, a, color, formato = T.RGBAFormat) => {
  const t = new T.DataTexture(new Uint8Array(formato === T.RedFormat ? [r] : [r, v, a, 255]), 1, 1, formato)
  t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.flipY = true; t.anisotropy = 8
  if (color) t.colorSpace = T.SRGBColorSpace
  t.needsUpdate = true; return t
}
export const llena = (t, datos, n) => { t.dispose(); t.image = { data: datos, width: n, height: n }; t.needsUpdate = true }
const repite = (t, u, v) => { t.repeat.set(u, v); return t }
const SUP = { piel: repite(datosTex(128, 128, 255), 6, 5), fibra: repite(datosTex(128, 128, 255), 4, 4), huella: repite(datosTex(0, 40, 0), 1.5, 1) }
// Solo se distinguen de cerca: se dibujan ya con el 3D a la vista.
export async function superficies(pausa) {
  const r = azar(97)
  // piel de naranja: manchas suaves de varios tamaños
  const piel = lienzo(256, (c, n) => { c.fillStyle = '#808080'; c.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { const x = r() * n, y = r() * n, s = 1.5 + r() * 4, g = c.createRadialGradient(x, y, 0, x, y, s); const k = r() > 0.5 ? 255 : 0; g.addColorStop(0, `rgba(${k},${k},${k},.16)`); g.addColorStop(1, `rgba(${k},${k},${k},0)`); c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2) } })
  await pausa()
  // papel: fibras finas
  const fibra = lienzo(256, (c, n) => { c.fillStyle = '#808080'; c.fillRect(0, 0, n, n); c.lineCap = 'round'; for (let i = 0; i < 1800; i++) { const x = r() * n, y = r() * n, a = r() * 6.3, l = 2 + r() * 7, k = r() > 0.5 ? 255 : 0; c.strokeStyle = `rgba(${k},${k},${k},.22)`; c.lineWidth = 0.6 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke() } })
  await pausa()
  // huellas y polvo sobre el vidrio (canal verde = rugosidad)
  const huella = lienzo(512, (c, n) => {
    c.fillStyle = 'rgb(0,40,0)'; c.fillRect(0, 0, n, n)
    for (let k = 0; k < 7; k++) { const x = r() * n, y = r() * n, s = 30 + r() * 40; c.save(); c.translate(x, y); c.rotate(r() * 6.3); for (let j = 0; j < 14; j++) { c.strokeStyle = `rgba(0,255,0,${0.05 + r() * 0.06})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, s * (1 - j / 16), s * 0.72 * (1 - j / 16), 0, 0, 6.3); c.stroke() } c.restore() }
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(0,255,0,${r() * 0.25})`; c.fillRect(r() * n, r() * n, 1 + r() * 1.5, 1 + r() * 1.5) }
  })
  await pausa(); llena(SUP.huella, huella, 512)
  await pausa(); llena(SUP.piel, normalDe(piel, 256, 2.2), 256)
  await pausa(); llena(SUP.fibra, normalDe(fibra, 256, 1.6), 256)
}

// Todos los materiales de los frascos usan las mismas piezas (capa brillante, tela, mapas) aunque sea en cero: así la tarjeta
// de video prepara un solo programa para todos y no uno por material. Lo opaco va con mezcla «reemplaza» por lo mismo.
const BLANCA = datosTex(255, 255, 255, true), PLANA = datosTex(128, 128, 255), PAREJA = datosTex(255, 255, 255), CASI = 1e-4
const mate = o => {
  const m = new T.MeshPhysicalMaterial({ map: BLANCA, normalMap: PLANA, normalScale: new T.Vector2(0, 0), roughnessMap: PAREJA, clearcoat: CASI, sheen: 1, ...o })
  if (!m.transparent && !m.transmission) Object.assign(m, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor })
  return m
}
// La cara de atrás como geometría aparte: con DoubleSide sería otro programa.
const dosCaras = g => {
  const h = g.clone(), n = h.attributes.normal.array, i = h.index.array
  for (let k = 0; k < n.length; k++) n[k] = -n[k]
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]
  return mergeGeometries([g, h], false)
}

// real: vidrio que deja pasar la luz y se tiñe con el grosor (en el patio). Sin real: vidrio translúcido (retratos sobre transparente).
export function materiales(env, real = false) {
  const vidrio = (c, at, d) => real
    ? mate({ color: 0xffffff, transmission: 1, thickness: 0.7, ior: 1.52, roughness: 0.09, roughnessMap: SUP.huella, attenuationColor: new T.Color(c), attenuationDistance: d, envMap: env, envMapIntensity: 1.9, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1 })
    : mate({ color: at, roughness: 0.06, transparent: true, opacity: 0.84, envMap: env, envMapIntensity: 2.1, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1 })
  return {
    ambar: vidrio(0xb4520c, 0x571a03, 0.42),
    oscuro: real ? mate({ color: 0xffffff, transmission: 1, thickness: 0.7, ior: 1.52, roughness: 0.05, attenuationColor: new T.Color(0x3a1406), attenuationDistance: 0.09, envMap: env, envMapIntensity: 1.8, clearcoat: 1, clearcoatRoughness: 0.03 }) : mate({ color: 0x1c0d07, roughness: 0.09, envMap: env, envMapIntensity: 1.6, clearcoat: 1, clearcoatRoughness: 0.04 }),
    liquido: mate({ color: 0x3a1203, roughness: 0.12, envMap: env, envMapIntensity: 0.7, clearcoat: 0.6 }),
    pipeta: real ? mate({ color: 0xfff1de, transmission: 1, thickness: 0.08, ior: 1.5, roughness: 0.05, envMap: env }) : mate({ color: 0xffc98a, roughness: 0.1, envMap: env, transparent: true, opacity: 0.35 }),
    goma: mate({ color: 0x0c0b0b, roughness: 0.34, envMap: env, envMapIntensity: 0.9 }),
    brillo: mate({ color: 0x090808, roughness: 0.14, envMap: env, envMapIntensity: 1.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
    crema: mate({ color: 0xf2e2bd, roughness: 0.3, envMap: env, envMapIntensity: 0.7, clearcoat: 0.6, clearcoatRoughness: 0.15 }),
    carton: mate({ color: 0xb08d63, roughness: 0.95, envMapIntensity: 0.4 }),
    lechoso: mate({ color: 0xeadfdd, roughness: 0.28, envMap: env, envMapIntensity: 0.9, clearcoat: 0.5 }),
    blanco: mate({ color: 0xf1ece6, roughness: 0.42, envMap: env, envMapIntensity: 0.6, }),
    // polipropileno blanco del stick: blanco frío, satinado, con piel de naranja y una capa que brilla poco
    plastico: mate({ color: 0xf2f6fa, roughness: 0.3, normalMap: SUP.piel, normalScale: new T.Vector2(0.22, 0.22), clearcoat: 0.55, clearcoatRoughness: 0.2, sheen: 0.12, sheenRoughness: 0.6, sheenColor: 0xffffff, envMap: env, envMapIntensity: 0.85, specularIntensity: 0.7 }),
    rueda: mate({ color: 0xeeeeea, roughness: 0.5, envMap: env, envMapIntensity: 0.6 }),
    hueco: mate({ color: 0xd9d8d3, roughness: 0.6 }),
    fibra: SUP.fibra,
  }
}

// Medidas en unidades de escena. Todos miden cerca de 3 de alto.
const moldes = new WeakMap()
function molde(tipo, mat) {
  if (!moldes.has(mat)) moldes.set(mat, new Map())
  const de = moldes.get(mat); if (de.has(tipo)) return de.get(tipo)
  const g = armaFrasco(tipo, mat), juntos = new Map(); g.updateMatrixWorld(true)
  g.traverse(o => { if (!o.isMesh) return; const k = o.material.uuid + o.castShadow; if (!juntos.has(k)) juntos.set(k, { m: o.material, sombra: o.castShadow, geos: [] }); const b = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const n in b.attributes) if (!['position', 'normal', 'uv'].includes(n)) b.deleteAttribute(n); juntos.get(k).geos.push(b) })
  // Primero lo que da sombra, junto por cara: three decide la cara de la sombra según la del material.
  const partes = [...juntos.values()].sort((a, b) => b.sombra - a.sombra || a.m.side - b.m.side), geo = mergeGeometries(partes.flatMap(p => p.geos), false); geo.computeBoundingSphere(); geo.computeBoundingBox()
  let desde = 0, guia = null
  for (const p of partes) {
    p.desde = desde; p.cuantos = p.geos.reduce((s, b) => s + b.index.count, 0); desde += p.cuantos
    if (p.sombra) { if (guia?.m.side !== p.m.side) { guia = p; p.sombra = 0 } else p.sombra = false; guia.sombra += p.cuantos }
    p.geo = new T.BufferGeometry(); p.geo.setIndex(geo.index); for (const n in geo.attributes) p.geo.setAttribute(n, geo.attributes[n])
    p.geo.boundingSphere = geo.boundingSphere; p.geo.boundingBox = geo.boundingBox; p.geo.setDrawRange(p.desde, p.cuantos)
  }
  const r = { partes, datos: g.userData }; de.set(tipo, r); return r
}
export function frasco(tipo, mat) {
  const { partes, datos } = molde(tipo, mat), g = new T.Group(), et = datos.etiqueta.clone()
  for (const p of partes) {
    const o = new T.Mesh(p.geo, p.m === datos.etiqueta ? et : p.m); o.matrixAutoUpdate = false; g.add(o)
    // Una malla da la sombra de todas las de su misma cara.
    if (p.sombra) { o.castShadow = true; o.onBeforeShadow = () => p.geo.setDrawRange(p.desde, p.sombra); o.onAfterShadow = () => p.geo.setDrawRange(p.desde, p.cuantos) }
  }
  g.userData = { ...datos, etiqueta: et }; return g
}
function armaFrasco(tipo, mat) {
  const g = new T.Group(), suma = (geo, m, y = 0, sombra = true) => { const o = new T.Mesh(geo, m); o.position.y = y; o.castShadow = sombra; o.receiveShadow = false; g.add(o); return o }
  let et
  if (tipo === 'gotero' || tipo === 'negro') {
    const R = 0.5, vid = tipo === 'negro' ? mat.oscuro : mat.ambar
    suma(torno([[0, 0.03], [R * 0.7, 0.03], ...arco(R - 0.1, 0.12, 0.1, -P / 2, 0), [R, 1.5], ...arco(R - 0.3, 1.5, 0.3, 0, P * 0.36, 10), [0.27, 1.86], [0.25, 1.93], [0.25, 2.02], [0, 2.02]]), vid)
    if (tipo === 'gotero') {
      suma(torno([[0, 0.08], [R - 0.08, 0.08], [R - 0.05, 0.16], [R - 0.05, 1.46], [0, 1.46]], 48), mat.liquido, 0, false)
      suma(new T.CylinderGeometry(0.06, 0.06, 1.7, 20), mat.pipeta, 1.2, false)
    }
    suma(torno([[0.33, 1.93], [0.345, 1.935], [0.345, 1.985], [0.33, 1.99]], 64), mat.brillo)
    suma(estriada(0.35, 0.36), mat.goma, 2.17)
    suma(torno([[0.35, 2.35], [0.33, 2.36], [0.325, 2.44], [0.3, 2.465], [0.2, 2.47]], 64), mat.brillo)
    suma(torno([[0.21, 2.46], [0.19, 2.54], [0.18, 2.66], [0.18, 2.92], ...arco(0.06, 2.95, 0.12, 0, P / 2, 10), [0, 3.07]], 48), mat.goma)
    et = { r: R + 0.006, y: 0.83, h: 1.28, ang: P * 1.72 }
  } else if (tipo === 'microdosis') {
    const R = 0.58
    suma(torno([[0, 0.03], [R * 0.7, 0.03], ...arco(R - 0.12, 0.14, 0.12, -P / 2, 0), [R, 1.72], ...arco(R - 0.22, 1.74, 0.22, 0, P * 0.4, 10), [0.36, 2.02], [0.35, 2.12], [0, 2.12]]), mat.ambar)
    suma(torno([[0, 0.08], [R - 0.08, 0.08], [R - 0.05, 0.18], [R - 0.05, 1.74], [0.3, 1.92], [0, 1.92]], 48), mat.liquido, 0, false)
    suma(torno([[0.41, 2.04], [0.425, 2.05], [0.425, 2.24], [0.4, 2.28], [0.36, 2.3]], 72), mat.blanco)
    suma(estriada(0.36, 0.42, 30, 0.04), mat.blanco, 2.5)
    suma(torno([[0.358, 2.7], ...arco(0.28, 2.71, 0.075, 0, P / 2, 8), [0, 2.79]], 72), mat.blanco)
    et = { r: R + 0.006, y: 1.03, h: 1.46, ang: P * 1.78 }
  } else if (tipo === 'stick') {
    // Medido sobre la foto del producto: frente 0.43 del alto, tapa del 24 %, etiqueta del 33 al 80 % y muesca abajo con la rueda de giro.
    const R = 0.64, Q = P * 0.36, pl = mat.plastico
    const faldon = new T.LatheGeometry([[R - 0.035, 0.012], [R - 0.012, 0], [R, 0.02], [R, 0.3]].map(p => new T.Vector2(...p)), 120, Q / 2, P * 2 - Q)
    suma(faldon, pl); suma(dosCaras(new T.LatheGeometry([[R - 0.03, 0.3], [R - 0.03, 0.012]].map(p => new T.Vector2(...p)), 120, Q / 2, P * 2 - Q)), mat.hueco, 0, false)
    suma(dosCaras(torno([[0, 0.02], [R - 0.1, 0.02], [R - 0.1, 0.31], [0, 0.31]], 72)), mat.hueco, 0, false)
    suma(dosCaras(estriada(R - 0.055, 0.19, 64, 0.025)), mat.rueda, 0.125)
    suma(torno([[R, 0.3], [R, 2.2], [R - 0.004, 2.215], [R - 0.022, 2.228], [R - 0.022, 2.244], [0, 2.244]], 120), pl)
    suma(torno([[0, 2.236], [R - 0.022, 2.236], [R - 0.004, 2.252], [R + 0.004, 2.27], [R + 0.004, 2.74], ...arco(R - 0.2, 2.74, 0.204, 0, P / 2, 14), [0.2, 2.955], [0, 2.965]], 120), pl); suma(torno([[R - 0.003, 2.226], [R - 0.003, 2.258]], 120), mate({ color: 0x6d6f75, roughness: 0.8 }), 0, false); suma(torno([[R + 0.001, 0.29], [R + 0.001, 0.31]], 120), mate({ color: 0xa9abb0, roughness: 0.7 }), 0, false); for (const o of g.children) if (o.material === pl) o.receiveShadow = true
    et = { r: R + 0.004, y: 1.25, h: 1.38, ang: P * 0.7, papel: true }
    for (const o of g.children) o.scale.z = 0.56
  } else if (tipo === 'carton') {
    const R = 0.6
    suma(torno([[0, 0], [R - 0.03, 0], [R, 0.03], [R, 2.16], [R - 0.02, 2.18], [R - 0.02, 2.21], [R, 2.23], [R, 2.9], [R - 0.03, 2.93], [0, 2.93]]), mat.carton); et = { r: R + 0.005, y: 1.16, h: 1.82, ang: P * 1.9 }
  } else if (tipo === 'bomba') {
    const R = 0.52
    suma(torno([[0, 0.02], [R * 0.7, 0.02], ...arco(R - 0.1, 0.12, 0.1, -P / 2, 0), [R, 1.62], ...arco(R - 0.32, 1.64, 0.32, 0, P * 0.42, 12), [0.2, 2.02], [0.2, 2.08], [0, 2.08]]), mat.crema)
    suma(estriada(0.235, 0.2, 30, 0.03), mat.blanco, 2.17); suma(torno([[0.235, 2.27], [0.2, 2.3], [0.1, 2.31], [0.09, 2.34], [0.09, 2.6], [0, 2.6]], 48), mat.blanco)
    suma(torno([[0, 2.58], [0.19, 2.59], [0.2, 2.63], [0.19, 2.76], [0.15, 2.8], [0, 2.81]], 48), mat.blanco)
    const pico = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, 2.7, 0), new T.Vector3(-0.35, 2.71, 0.1), new T.Vector3(-0.62, 2.66, 0.18), new T.Vector3(-0.68, 2.56, 0.2)]), 20, 0.065, 14), mat.blanco); pico.castShadow = true; g.add(pico)
    et = { r: R + 0.005, y: 0.88, h: 1.4, ang: P * 1.8 }
  } else if (tipo === 'tubo') {
    const R = 0.23
    suma(torno([[0, 0], [R - 0.05, 0], ...arco(R - 0.05, 0.05, 0.05, -P / 2, 0), [R, 2.02], [R - 0.03, 2.06], [0.15, 2.1], [0.15, 2.2], [0, 2.2]], 48), mat.lechoso); suma(estriada(0.2, 0.2, 24, 0.04), mat.lechoso, 2.24)
    suma(torno([[0.2, 2.34], [0.2, 2.9], ...arco(0.14, 2.92, 0.06, 0, P / 2, 6), [0, 2.98]], 48), mat.blanco); et = { r: R + 0.004, y: 1.1, h: 1.66, ang: P * 1.9 }
  } else if (tipo === 'tarro') {
    // de canto y recargado, para que se lea la tapa
    const R = 1.04, j = new T.Group(); g.add(j); const mete = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = true; j.add(o); return o }
    mete(torno([[0, 0], [R - 0.14, 0], ...arco(R - 0.14, 0.08, 0.08, -P / 2, 0), [R - 0.06, 0.34], [0, 0.34]], 96), mat.brillo)
    mete(torno([[R - 0.05, 0.36], [R, 0.37], [R, 0.66], ...arco(R - 0.08, 0.66, 0.08, 0, P / 2, 8), [0, 0.74]], 96), mat.brillo)
    const m = mate({ roughness: 0.45, envMapIntensity: 0.7 }), tapa = mete(new T.CircleGeometry(R - 0.13, 96), m); tapa.rotation.x = -P / 2; tapa.position.y = 0.746
    j.rotation.x = P / 2 - 0.2; j.position.set(0, R + 0.02, -0.28); g.userData = { etiqueta: m, aspecto: 1, alto: 2.1 }; return g
  } else {
    const R = 0.47
    suma(torno([[0, 0.03], [R * 0.7, 0.03], ...arco(R - 0.11, 0.13, 0.11, -P / 2, 0), [R, 1.12], ...arco(R - 0.14, 1.12, 0.14, 0, P * 0.42, 10), [0.36, 1.36], [0.36, 1.42], [0, 1.42]]), mat.ambar)
    suma(torno([[0, 0.08], [R - 0.08, 0.08], [R - 0.05, 0.18], [R - 0.05, 1.1], [0, 1.2]], 48), mat.liquido, 0, false)
    suma(torno([[0.4, 1.4], [0.425, 1.41], [0.43, 1.47], [0.42, 1.5], [0.425, 2.6], ...arco(0.3, 2.62, 0.125, 0, P / 2, 12), [0, 2.76]], 72), mat.brillo)
    et = { r: R + 0.006, y: 0.62, h: 0.88, ang: P * 1.72 }
  }
  const geo = new T.CylinderGeometry(et.r, et.r, et.h, 96, 1, true, -et.ang / 2, et.ang)
  const m = mate({ roughness: 0.5, envMapIntensity: 0.7, sheen: 0.35, sheenRoughness: 0.8, sheenColor: 0xffffff, normalMap: mat.fibra, normalScale: new T.Vector2(0.18, 0.18) })
  if (et.papel) Object.assign(m, { roughness: 0.62, sheen: 0.18, clearcoat: 0.12, clearcoatRoughness: 0.5 })
  const etiqueta = new T.Mesh(geo, m); etiqueta.position.y = et.y; etiqueta.castShadow = true; if (tipo === 'stick') etiqueta.scale.z = 0.56; g.add(etiqueta)
  g.userData = { etiqueta: m, aspecto: (et.r * et.ang) / et.h, alto: tipo === 'rollon' ? 2.76 : 3 }
  return g
}

const F = (c, peso, tam, est = 'normal') => { c.font = `${peso} ${tam}px "Archivo Etiqueta", "Archivo Narrow", Arial, sans-serif`; if ('fontStretch' in c) c.fontStretch = est }
function linea(c, t, x, y, ancho, peso, tam, est, color) {
  F(c, peso, tam, est); c.fillStyle = color; const w = c.measureText(t).width
  c.save(); c.translate(x, y); if (w > ancho) c.scale(ancho / w, 1); c.fillText(t, 0, 0); c.restore()
}
const marca = (c, x, y, tam, color) => { c.font = `600 ${tam}px Georgia, serif`; c.fillStyle = color; c.fillText('Sumar', x, y) }
const cache = new Map()
export function etiqueta(p, aspecto, logo, escala = 1) {
  const llave = p.slug + ':' + escala
  if (cache.has(llave)) { const t = cache.get(llave); cache.delete(llave); cache.set(llave, t); return t }
  const H = 1024, W = Math.round(H * aspecto), cv = lienzoNuevo(); cv.width = Math.round(W * escala); cv.height = Math.round(H * escala)
  const c = cv.getContext('2d', { willReadFrequently: true }); c.imageSmoothingQuality = 'high'; c.scale(cv.width / W, cv.height / H)
  const x = W / 2, e = p.etiqueta, tinta = '#2b2a33'
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'
  const an = W * 0.335
  const log = (cy, s) => c.drawImage(logo, x - s / 2, cy - s / 2, s, s)
  if (e.modelo === 'micro') {
    c.fillStyle = '#efe9e6'; c.fillRect(0, 0, W, H); c.fillStyle = e.color; c.fillRect(0, 0, W, 330); c.fillRect(0, H - 130, W, 130)
    log(140, 215); marca(c, x, 302, 74, '#3a0a0c')
    linea(c, 'SUPLEMENTO ALIMENTICIO HERBAL', x, 425, an, 500, 40, 'semi-condensed', e.color)
    linea(c, e.titulo, x, 620, an * 0.94, 800, 170, 'condensed', tinta)
    c.fillStyle = tinta; c.fillRect(x - an / 2, 664, an, 4)
    linea(c, 'MICRODOSIS', x, 776, an, 600, 88, 'condensed', tinta)
    linea(c, 'CONT. NETO 30 ML', x, H - 45, an, 500, 52, 'normal', '#5d0a10')
  } else if (e.modelo === 'cbd') {
    c.fillStyle = e.color; c.fillRect(0, 0, W, H)
    c.fillStyle = '#fbfaf5'; c.beginPath(); c.ellipse(x, H / 2, an * 0.5, H * 0.485, 0, 0, 7); c.fill()
    c.lineWidth = 6; c.strokeStyle = '#191710'; c.beginPath(); c.ellipse(x, H / 2, an * 0.46, H * 0.455, 0, 0, 7); c.stroke()
    log(245, 320); linea(c, 'Cannabidiol', x, 560, an * 0.6, 600, 92, 'normal', '#191710')
    linea(c, 'FULL SPECTRUM', x, 770, an * 0.5, 600, 54, 'normal', '#191710'); linea(c, e.titulo, x, 845, an * 0.4, 600, 60, 'normal', '#191710')
  } else if (e.modelo === 'aroma') {
    c.fillStyle = '#ece8e0'; c.fillRect(0, 0, W, H); c.fillStyle = e.color; c.fillRect(0, 0, W, 400); c.fillRect(0, H - 150, W, 150)
    log(160, 250); marca(c, x, 365, 90, '#2a1b2a')
    linea(c, 'AROMATERAPIA', x, 490, an * 0.8, 600, 62, 'normal', tinta); linea(c, 'HERBAL', x, 575, an * 0.5, 600, 60, 'normal', tinta)
    linea(c, 'AROMAZEN', x, 700, an * 0.96, 800, 116, 'normal', tinta); c.fillStyle = tinta; c.fillRect(x - an / 2, 730, an, 4)
    linea(c, e.titulo, x, 822, an * 0.8, 700, 72, 'normal', '#4b4a30')
    linea(c, 'CONT. NETO 5 ML', x, H - 50, an * 0.8, 500, 60, 'normal', '#fff')
  } else if (e.modelo === 'propoleo') {
    c.fillStyle = '#f2a21a'; c.fillRect(0, 0, W, H); const q = 62, h = q * Math.sqrt(3)
    for (let i = 0; i * q * 1.5 < W + q; i++) for (let k = -1; k * h < H + h; k++) { const a = i * q * 1.5, b = k * h + (i % 2) * h / 2, g = c.createRadialGradient(a - 12, b - 16, 4, a, b, q); g.addColorStop(0, '#ffd25a'); g.addColorStop(0.7, '#f5a91f'); g.addColorStop(1, '#c86f08'); c.fillStyle = g; c.beginPath(); for (let t = 0; t < 6; t++) c.lineTo(a + Math.cos(t * P / 3) * q * 0.94, b + Math.sin(t * P / 3) * q * 0.94); c.fill() }
    log(215, 330); c.lineJoin = 'round'; F(c, 900, 190); const w = c.measureText('PROPÓLEO').width; c.save(); c.translate(x, 610); c.scale(Math.min(1, an / w), 1); c.lineWidth = 26; c.strokeStyle = '#ffe9b0'; c.strokeText('PROPÓLEO', 0, 0); c.fillStyle = '#3a1c05'; c.fillText('PROPÓLEO', 0, 0); c.restore()
    c.fillStyle = '#fff3d0'; c.fillRect(x - an * 0.46, 680, an * 0.92, 150); linea(c, 'NATURAL', x, 786, an * 0.7, 800, 100, 'normal', '#3a1c05')
  } else if (e.modelo === 'coco' && p.tipo === 'stick') {
    // Etiqueta de papel con foto de coco rallado (rosa lila), como la del producto. Se omite la frase de salud y los sellos.
    const r = azar(71), v = '#1f6d2b', borde = '#0d2a12'
    c.fillStyle = '#e8d9de'; c.fillRect(0, 0, W, H)
    const nube = c.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, W * 0.75); nube.addColorStop(0, 'rgba(255,248,250,.5)'); nube.addColorStop(1, 'rgba(176,140,156,.35)'); c.fillStyle = nube; c.fillRect(0, 0, W, H)
    c.lineCap = 'round'
    for (let i = 0; i < W * 2.6; i++) {
      const a = r() * W, b = r() * H, t = (r() - 0.5) * 1.3 + (r() > 0.5 ? 0 : P), l = 14 + r() * 38, w = 3 + r() * 7, ca = Math.cos(t) * l, sa = Math.sin(t) * l
      c.strokeStyle = 'rgba(150,108,126,.28)'; c.lineWidth = w + 3; c.beginPath(); c.moveTo(a + 2, b + 3); c.quadraticCurveTo(a + ca * 0.5 + 6, b + sa * 0.5 + 3, a + ca + 2, b + sa + 3); c.stroke()
      c.strokeStyle = ['#fffafb', '#f6eef1', '#eadfe4', '#ffffff'][Math.floor(r() * 4)]; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + ca * 0.5 + 6, b + sa * 0.5, a + ca, b + sa); c.stroke()
    }
    c.fillStyle = 'rgba(232,217,222,.32)'; c.fillRect(0, 0, W, H)
    // SU (cuatro hojas) MAR
    const hy = 150, hoja = (ang) => { c.save(); c.translate(x, hy); c.rotate(ang); const g = c.createLinearGradient(0, 0, 0, -62); g.addColorStop(0, '#2f7a2a'); g.addColorStop(1, '#63b246'); c.fillStyle = g; c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(30, -34, 0, -66); c.quadraticCurveTo(-30, -34, 0, -6); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -10); c.lineTo(0, -56); c.stroke(); c.restore() }
    for (let k = 0; k < 4; k++) hoja(k * P / 2)
    c.fillStyle = '#7d7478'; F(c, 300, 54); c.textAlign = 'right'; c.fillText('SU', x - 74, hy + 20); c.textAlign = 'left'; c.fillText('MAR', x + 74, hy + 20); c.textAlign = 'center'
    const grueso = (t, y, ancho, tam) => { F(c, 900, tam); const w = c.measureText(t).width, k = Math.min(1, ancho / w); c.save(); c.translate(x, y); c.scale(k, 1); c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = borde; c.strokeText(t, 0, 0); c.fillStyle = v; c.fillText(t, 0, 0); c.lineWidth = 2; c.strokeStyle = 'rgba(120,190,110,.5)'; c.strokeText(t, 0, -2); c.restore() }
    grueso('DESODORANTE', 355, W * 0.86, 128); grueso('DE  COCO', 480, W * 0.6, 128)
    linea(c, 'Producto 100% Natural', x, 565, W * 0.56, 600, 50, 'normal', '#356b2a'); linea(c, 'Orgánico       Vegano', x, 622, W * 0.56, 600, 50, 'normal', '#356b2a')
    // coco partido, coco entero y hojas
    const cx = x + 10, cy = 805
    const hojas = (hx, hy2, a, l) => { c.save(); c.translate(hx, hy2); c.rotate(a); const g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, '#1f6b25'); g.addColorStop(1, '#6cbf4a'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -l * 0.16, l, 0); c.quadraticCurveTo(l * 0.5, l * 0.1, 0, 0); c.fill(); c.restore() }
    hojas(cx - 70, cy + 70, P + 0.25, 120); hojas(cx - 70, cy + 76, P - 0.1, 140); hojas(cx + 34, cy - 52, -1.15, 62); hojas(cx + 42, cy - 54, -1.45, 70); hojas(cx + 50, cy - 50, -0.85, 56)
    const peludo = (ox, oy, rx, ry, base) => { const g = c.createRadialGradient(ox - rx * 0.3, oy - ry * 0.4, 6, ox, oy, rx * 1.1); g.addColorStop(0, '#b3652b'); g.addColorStop(0.6, base); g.addColorStop(1, '#3c1a08'); c.fillStyle = g; c.beginPath(); c.ellipse(ox, oy, rx, ry, 0, 0, 7); c.fill(); c.lineWidth = 2; for (let i = 0; i < 160; i++) { const a = r() * 7, d = r(); c.strokeStyle = r() > 0.5 ? 'rgba(60,25,8,.5)' : 'rgba(205,130,70,.45)'; c.beginPath(); const px = ox + Math.cos(a) * rx * d, py = oy + Math.sin(a) * ry * d; c.moveTo(px, py); c.lineTo(px + Math.cos(a + 1.4) * 9, py + Math.sin(a + 1.4) * 9); c.stroke() } }
    peludo(cx - 50, cy, 82, 74, '#7a3a12')
    c.save(); c.translate(cx + 50, cy + 12); c.rotate(-0.35); peludo(0, 0, 78, 66, '#6d3210'); c.fillStyle = '#fbf8f2'; c.beginPath(); c.ellipse(4, -6, 64, 52, 0, 0, 7); c.fill(); const g = c.createRadialGradient(10, -8, 4, 4, -6, 50); g.addColorStop(0, '#fffefb'); g.addColorStop(1, '#e8e1d4'); c.fillStyle = g; c.beginPath(); c.ellipse(6, -6, 48, 38, 0, 0, 7); c.fill(); c.restore()
    c.textAlign = 'left'; linea(c, 'CONT. NETO', 70, 905, W * 0.2, 500, 30, 'normal', '#3b3236'); F(c, 800, 52); c.fillStyle = '#1e1a1c'; c.fillText('40 grs', 70, 965); c.textAlign = 'center'
  } else if (e.modelo === 'coco') {
    const an = p.tipo === 'stick' ? W * 0.9 : W * 0.335, v = '#1d5a2e', r = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(71)
    c.fillStyle = '#ece7ea'; c.fillRect(0, 0, W, H); c.lineCap = 'round'
    for (let i = 0; i < W * 0.9; i++) { const a = r() * W, b = r() * H, t = r() * 6.3, l = 20 + r() * 50; c.strokeStyle = ['#ffffff', '#f7f3f5', '#d9cfd6', '#e6dee4'][Math.floor(r() * 4)]; c.lineWidth = 5 + r() * 9; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + Math.cos(t) * l * 0.5 + 9, b + Math.sin(t) * l * 0.5, a + Math.cos(t) * l, b + Math.sin(t) * l); c.stroke() }
    log(140, 200); linea(c, 'DESODORANTE', x, 365, an * 0.94, 900, 130, 'normal', v); linea(c, 'DE COCO', x, 490, an * 0.7, 900, 130, 'normal', v)
    linea(c, '100% natural, vegano', x, 565, an * 0.8, 600, 54, 'normal', '#2b4a33')
    const y = 735, R = 118; c.fillStyle = '#3f8a3c'; for (const t of [-2.7, -2.2, -0.9, -0.4]) { c.save(); c.translate(x, y + 30); c.rotate(t); c.beginPath(); c.ellipse(R * 1.25, 0, R * 0.62, 24, 0, 0, 7); c.fill(); c.restore() }
    for (const [q, k] of [[1, '#5a3417'], [0.86, '#fffdf7'], [0.62, '#e6ddd2'], [0.5, '#f6f0e8']]) { c.fillStyle = k; c.beginPath(); c.ellipse(x, y, R * q, R * q * 0.92, 0, 0, 7); c.fill() }
    linea(c, p.tipo === 'stick' ? 'CONT. NETO 40 G' : 'CONT. NETO 60 G', x, H - 60, an * 0.7, 700, 56, 'normal', '#26352a')
  } else if (e.modelo === 'crema') {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fffdf4'); g.addColorStop(0.5, '#fbeeb0'); g.addColorStop(1, '#f0b92a'); c.fillStyle = g; c.fillRect(0, 0, W, H)
    log(140, 220); linea(c, 'CREMA CORPORAL', x, 350, an, 900, 120, 'normal', '#4a2a0a'); linea(c, 'HUMECTANTE', x, 462, an * 0.92, 900, 112, 'normal', '#4a2a0a'); linea(c, 'Para todo tipo de piel', x, 540, an * 0.86, 600, 54, 'normal', '#7a3f0c')
    c.fillStyle = '#3c6b2a'; for (const t of [-2.75, -2.3, -0.85, -0.35]) { c.save(); c.translate(x, 790); c.rotate(t); c.beginPath(); c.ellipse(150, 0, 100, 34, 0, 0, 7); c.fill(); c.restore() }
    for (const [a, b, q, k, l] of [[-95, 755, 78, '#6b3413', '#a8632c'], [88, 748, 80, '#7a3d17', '#b8703a'], [0, 715, 84, '#8a4a1e', '#c98248']]) { const z = c.createRadialGradient(x + a - 22, b - 26, 6, x + a, b, q); z.addColorStop(0, l); z.addColorStop(1, k); c.fillStyle = z; c.beginPath(); c.ellipse(x + a, b, q * 0.82, q, 0, 0, 7); c.fill() }
    c.fillStyle = '#fff8e6'; for (const [a, b, q] of [[-40, 830, 48], [28, 818, 54], [0, 852, 52], [66, 848, 36]]) { c.beginPath(); c.arc(x + a, b, q, 0, 7); c.fill() }
    linea(c, 'CONT. NETO 250 G', x, H - 40, an * 0.8, 700, 52, 'normal', '#4a2a0a')
  } else if (e.modelo === 'lubrisex') {
    c.fillStyle = '#d3131f'; c.fillRect(0, 0, W, H); c.fillStyle = '#3a3540'; c.fillRect(0, H - 120, W, 120); linea(c, 'LUBRISEX', x, 170, an * 1.1, 900, 120, 'normal', '#fff'); linea(c, 'NATURAL', x, 250, an, 700, 66, 'normal', '#ffe3a0')
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, 480, an * 0.46, 180, 0, 0, 7); c.fill(); log(480, Math.min(an * 0.8, 260)); linea(c, 'Lubricante íntimo', x, 760, an * 1.05, 600, 64, 'normal', '#fff'); linea(c, 'unisex', x, 832, an * 0.8, 600, 64, 'normal', '#fff')
  } else if (e.modelo === 'unguento') {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f4dc2c'); g.addColorStop(0.45, '#f1e27a'); g.addColorStop(0.62, '#8ccbe0'); g.addColorStop(0.8, '#5fb1d6'); g.addColorStop(1, '#f0d22a'); c.fillStyle = g; c.fillRect(0, 0, W, H)
    c.strokeStyle = '#1f4a1c'; c.lineWidth = 10; for (const r of [490, 420]) { c.beginPath(); c.arc(x, H / 2, r, 0, 7); c.stroke() }
    for (let i = 0; i < 44; i++) { c.save(); c.translate(x, H / 2); c.rotate(i * P / 22); c.fillStyle = i % 2 ? '#1f4a1c' : '#c2291d'; c.beginPath(); c.moveTo(-18, -434); c.lineTo(18, -434); c.lineTo(0, -476); c.fill(); c.restore() }
    log(250, 230); c.font = '900 10px "Archivo Etiqueta"'; linea(c, 'UNGÜENTO', x, 520, 680, 900, 160, 'normal', '#16380f'); linea(c, 'CBD', x, 660, 420, 900, 140, 'normal', '#16380f'); linea(c, 'Producto natural', x, 750, 480, 700, 62, 'normal', '#16380f')
  } else {
    c.fillStyle = '#f4f4f1'; c.fillRect(0, 0, W, H)
    c.fillStyle = e.color; c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 360); c.quadraticCurveTo(x, 425, 0, 360); c.fill()
    log(160, 250); marca(c, x, 350, 88, e.claro ? '#fff' : '#23222b')
    linea(c, 'SUPLEMENTO ALIMENTICIO', x, 490, an, 500, 54, 'normal', e.tinta)
    linea(c, e.sobre, x, 575, an * 0.6, 600, 62, 'normal', tinta)
    linea(c, e.titulo, x, 685, an * 0.95, 800, 104, 'normal', '#24424a'); linea(c, '13+1', x, 795, an * 0.4, 700, 100, 'normal', '#24424a')
    c.fillStyle = e.tinta; c.fillRect(x - an / 2, 832, an, 4)
    c.fillStyle = e.pie; c.fillRect(0, H - 110, W, 110); linea(c, 'CONT. NETO 30 ML', x, H - 35, an, 500, 56, 'normal', '#fff')
  }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; cache.set(llave, t)
  // pocas grandes en memoria: la más vieja se suelta (si sigue a la vista, se vuelve a subir sola)
  if (escala > 0.5) { const g = [...cache.keys()].filter(k => k.endsWith(':' + escala)); if (g.length > 7) { cache.get(g[0]).dispose(); cache.delete(g[0]) } }
  return t
}
