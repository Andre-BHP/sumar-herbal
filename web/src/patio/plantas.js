// Plantas por código. Cada función devuelve una sola geometría con color por vértice (base oscura, punta clara).
import * as T from 'three'

const V = (x, y, z) => new T.Vector3(x, y, z)
export function azar(semilla) {
  let s = semilla >>> 0
  return (a = 1, b) => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    return b === undefined ? r * a : a + r * (b - a)
  }
}

export function unir(lista) {
  let nv = 0, ni = 0
  for (const g of lista) { nv += g.attributes.position.count; ni += g.index.count }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), ix = new Uint32Array(ni)
  let v = 0, i = 0
  for (const g of lista) {
    p.set(g.attributes.position.array, v * 3); n.set(g.attributes.normal.array, v * 3)
    if (g.attributes.color) c.set(g.attributes.color.array, v * 3); else c.fill(0.8, v * 3, (v + g.attributes.position.count) * 3)
    const a = g.index.array
    for (let k = 0; k < a.length; k++) ix[i + k] = a[k] + v
    v += g.attributes.position.count; i += a.length
  }
  const r = new T.BufferGeometry()
  r.setAttribute('position', new T.BufferAttribute(p, 3)); r.setAttribute('normal', new T.BufferAttribute(n, 3))
  r.setAttribute('color', new T.BufferAttribute(c, 3)); r.setIndex(new T.BufferAttribute(ix, 1))
  return r
}
const m4 = new T.Matrix4(), eu = new T.Euler(), qu = new T.Quaternion()
const poner = (g, x, y, z, rx = 0, ry = 0, rz = 0, s = 1, orden = 'YXZ') => {
  const h = g.clone(); qu.setFromEuler(eu.set(rx, ry, rz, orden))
  return h.applyMatrix4(m4.compose(V(x, y, z), qu, typeof s === 'number' ? V(s, s, s) : s))
}

// Hoja a lo largo de +Y que se dobla hacia +Z.
export function hoja({ L = 1, W = 0.2, dobla = 0.6, pliegue = 0.35, perfil = 'lanza', sierra = 0, nv = 10, base = 0.35, nu = 4 }) {
  const pos = [], col = [], idx = []
  let y = 0, z = 0
  for (let j = 0; j <= nv; j++) {
    const t = j / nv, a = dobla * t
    if (j) { y += Math.cos(a) * L / nv; z += Math.sin(a) * L / nv }
    let w = perfil === 'lanza' ? Math.pow(Math.sin(Math.PI * Math.pow(t * 0.97 + 0.03, 0.75)), 0.8)
      : perfil === 'agave' ? (1 - Math.pow(t, 2.4)) * (0.62 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.15)))
      : Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.06)), 0.55)
    if (sierra && t < 0.95) w *= j % 2 ? 1 : 1 - sierra
    if (j === nv) w = 0.004
    for (let i = 0; i <= nu; i++) {
      const s = (i / nu) * 2 - 1, alza = Math.abs(s) * pliegue * w * W
      pos.push(s * w * W, y - Math.sin(a) * alza, z + Math.cos(a) * alza)
      const k = (base + (1 - base) * Math.pow(t, 0.7)) * (Math.abs(s) < 0.1 ? 1.12 : 1 - 0.1 * Math.abs(s))
      col.push(k, k, k)
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + nu + 1
    idx.push(a, a + 1, b, a + 1, b + 1, b)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setIndex(idx); g.computeVertexNormals()
  return g
}

function tallo(puntos, r0, r1, lados = 5, k = 0.6) {
  const c = new T.CatmullRomCurve3(puntos), g = new T.TubeGeometry(c, puntos.length * 3, 1, lados)
  const p = g.attributes.position, n = puntos.length * 3, col = new Float32Array(p.count * 3), q = V(), v = V()
  for (let j = 0; j <= n; j++) {
    c.getPointAt(j / n, q)
    for (let i = 0; i <= lados; i++) {
      const id = j * (lados + 1) + i
      v.fromBufferAttribute(p, id).sub(q).multiplyScalar(r0 + (r1 - r0) * j / n).add(q); p.setXYZ(id, v.x, v.y, v.z)
      col.fill(k, id * 3, id * 3 + 3)
    }
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.deleteAttribute('uv')
  return g
}

export function agave(sem, L = 1.5, n = 38) {
  const r = azar(sem), l = []
  for (let i = 0; i < n; i++) {
    const f = i / n, g = hoja({ L: L * (0.55 + 0.45 * Math.sin(Math.PI * (0.25 + f * 0.6))) * r(0.92, 1.06), W: L * 0.1, dobla: 0.5 - f * 0.7, pliegue: 0.75, perfil: 'agave', nv: 8, base: 0.3 })
    l.push(poner(g, 0, 0.02, 0, 1.32 - f * 1.2, i * 2.39996 + r(-0.08, 0.08), 0))
  }
  return unir(l)
}

export function organo(sem, n = 7, H = 4.2) {
  const r = azar(sem), l = []
  for (let k = 0; k < n; k++) {
    const h = k ? H * r(0.35, 0.95) : H, R = r(0.17, 0.23), ny = 26, nt = 60, cost = 10, pos = [], col = [], idx = []
    for (let j = 0; j <= ny; j++) {
      const dm = R * 1.1 / h, t = j < ny - 9 ? (j / (ny - 9)) * (1 - dm) : 1 - dm + dm * Math.sin((j - ny + 9) / 9 * Math.PI / 2), tapa = t > 1 - dm ? Math.sqrt(Math.max(0, 1 - Math.pow((t - 1 + dm) / dm, 2))) : 1
      const rr = R * tapa * (0.82 + 0.18 * Math.min(1, t * 5)) * (1 + 0.03 * Math.sin(t * 17 + k))
      for (let i = 0; i <= nt; i++) {
        const a = (i / nt) * Math.PI * 2, c = Math.abs(Math.cos(a * cost / 2)), q = rr * (0.8 + 0.24 * Math.pow(c, 0.8))
        pos.push(Math.cos(a) * q, t * h, Math.sin(a) * q)
        const b = (0.5 + 0.5 * Math.pow(c, 1.4)) * (0.5 + 0.5 * Math.min(1, t * 3)); col.push(b, b, b)
      }
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + nt + 1; idx.push(a, b, a + 1, a + 1, b, b + 1) }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals()
    const a = k * 2.4, d = k ? 0.3 + 0.17 * Math.sqrt(k) : 0
    l.push(poner(g, Math.cos(a) * d, 0, Math.sin(a) * d, r(-0.03, 0.03), 0, r(-0.03, 0.03)))
  }
  return unir(l)
}

export function nopal(sem, s = 1) {
  const r = azar(sem), l = []
  const penca = () => {
    const g = new T.SphereGeometry(1, 18, 12); g.deleteAttribute('uv')
    const p = g.attributes.position, c = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), w = 0.78 + 0.22 * (y * 0.5 + 0.5)
      p.setXYZ(i, p.getX(i) * 0.4 * w, y * 0.5 + 0.48, p.getZ(i) * 0.06); c.fill(0.5 + 0.5 * (y * 0.5 + 0.5), i * 3, i * 3 + 3)
    }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return g
  }
  const base = penca()
  const crece = (mat, niv, esc) => {
    const g = base.clone().applyMatrix4(mat.clone().scale(V(esc, esc, esc))); l.push(g)
    if (niv <= 0) {
      for (let i = -1; i < 2; i++) { const a = i * 0.5 + r(-0.12, 0.12); l.push(base.clone().applyMatrix4(mat.clone().multiply(new T.Matrix4().compose(V(Math.sin(a) * 0.36 * esc, (0.5 + Math.cos(a) * 0.45) * esc, 0), new T.Quaternion().setFromEuler(new T.Euler(0, 0, -a)), V(0.075, 0.12, 0.5))))) }
      return
    }
    const n = niv > 2 ? 3 : 2
    for (let i = 0; i < n; i++) {
      const a = (n === 1 ? 0 : (i / (n - 1)) * 2 - 1) * 0.75 + r(-0.15, 0.15)
      const m = mat.clone().multiply(new T.Matrix4().compose(V(Math.sin(a) * 0.33 * esc, (0.48 + Math.cos(a) * 0.43) * esc, 0), new T.Quaternion().setFromEuler(new T.Euler(r(-0.22, 0.22), r(-0.55, 0.55), -a * 0.85)), V(1, 1, 1)))
      crece(m, niv - 1, esc * r(0.74, 0.88))
    }
  }
  crece(new T.Matrix4(), 3, s)
  return unir(l)
}

export function palma(sem, L = 2.4, n = 11, alto = 0) {
  const r = azar(sem), l = []
  if (alto) l.push(tallo([V(0, 0, 0), V(0.06, alto * 0.5, 0.03), V(0, alto, 0)], 0.09, 0.06, 8, 0.45))
  for (let i = 0; i < n; i++) {
    const lo = L * r(0.8, 1.08), arco = r(1.2, 1.7), pts = [], N = 26, fr = []
    for (let j = 0; j <= 8; j++) { const t = j / 8, a = 0.12 + arco * t * t * 0.9; pts.push(j ? V(0, pts[j - 1].y + Math.cos(a) * lo / 8, pts[j - 1].z + Math.sin(a) * lo / 8) : V(0, 0, 0)) }
    const c = new T.CatmullRomCurve3(pts); fr.push(tallo(pts, 0.022, 0.006, 5, 0.6))
    for (let j = 3; j < N; j++) {
      const t = j / N, p = c.getPoint(t), tg = c.getTangent(t), incl = Math.atan2(tg.z, tg.y)
      const w = lo * 0.34 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08)), 0.7)
      const g = hoja({ L: w, W: w * 0.07, dobla: 0.5, pliegue: 0.3, nv: 4, base: 0.55 })
      for (const s of [-1, 1]) fr.push(poner(g, p.x, p.y, p.z, incl, 0, -s * (1.02 - t * 0.45), 1, 'XZY'))
    }
    l.push(poner(unir(fr), 0, alto, 0, r(0.05, 0.4), i * 2.39996, 0))
  }
  return unir(l)
}

export function platano(sem, L = 2.8, n = 7) {
  const r = azar(sem), l = []
  for (let i = 0; i < n; i++) {
    const lo = L * r(0.75, 1.05), al = r(0.5, 1.1), inc = r(0.12, 0.5)
    l.push(poner(unir([tallo([V(0, 0, 0), V(0, al * 0.5, 0.01), V(0, al, 0)], 0.04, 0.025, 6, 0.5), poner(hoja({ L: lo, W: lo * 0.15, dobla: r(0.8, 1.5), pliegue: 0.35, perfil: 'ancha', nv: 18, base: 0.5 }), 0, al, 0)]), 0, 0, 0, inc, i * 2.39996 + r(-0.3, 0.3), 0))
  }
  return unir(l)
}

export function canamo(sem, H = 3) {
  const r = azar(sem), l = [tallo([V(0, 0, 0), V(0.04, H * 0.4, 0.02), V(0, H * 0.75, -0.03), V(0.02, H, 0)], 0.035, 0.01, 7, 0.6)]
  const palma7 = (() => {
    const t = [], ang = [0, 0.48, -0.48, 0.98, -0.98, 1.55, -1.55], lar = [1, 0.93, 0.93, 0.72, 0.72, 0.4, 0.4]
    ang.forEach((a, i) => t.push(poner(hoja({ L: lar[i], W: 0.085 * (0.6 + 0.4 * lar[i]), dobla: 0.55, pliegue: 0.3, sierra: 0.3, nv: 16, nu: 2, base: 0.55 }), 0, 0, 0, 0, 0, -a)))
    return unir(t)
  })()
  const N = 12
  for (let i = 1; i <= N; i++) {
    const t = i / N, y = H * (0.12 + 0.88 * t), e = (0.5 + 0.62 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15))) * H / 3, pe = e * 0.5
    for (let k = 0; k < (i === N ? 5 : 3); k++) {
      const a = i * 1.2 + k * (Math.PI * 2 / (i === N ? 5 : 3)) + r(-0.2, 0.2), sube = 0.95 - t * 0.55
      const rama = unir([tallo([V(0, 0, 0), V(0, pe * 0.6, 0.01), V(0, pe, 0)], 0.012, 0.007, 4, 0.7), poner(palma7, 0, pe, 0, r(0.35, 0.75), 0, r(-0.15, 0.15), e)])
      l.push(poner(rama, 0, y, 0, sube, a, 0))
    }
  }
  return unir(l)
}

export function lavanda(sem, H = 1.7, n = 60, ancho = 0.5) {
  const r = azar(sem), tallos = [], flor = []
  const pet = new T.OctahedronGeometry(1, 0); pet.deleteAttribute('uv'); if (!pet.index) pet.setIndex([...Array(pet.attributes.position.count).keys()])
  const pinta = (g, k) => { const c = new Float32Array(g.attributes.position.count * 3).fill(k); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g }
  const espiga = []
  for (let v = 0; v < 12; v++) {
    const y = v < 2 ? v * 0.07 : 0.1 + v * 0.036, e = v < 2 ? 0.02 : 0.026 * Math.sin(Math.PI * (0.35 + v / 12 * 0.6)) + 0.004
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3 + v * 0.52 + r(-0.2, 0.2), b = r(0.8, 1.2)
      espiga.push(pinta(poner(pet, Math.cos(a) * e, y + r(-0.008, 0.008), Math.sin(a) * e, 0, -a, -0.62, V(0.011 * b, 0.034 * b, 0.012 * b)), r(0.5, 0.78) + 0.25 * (v / 12)))
    }
  }
  const esp = unir(espiga)
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, d = Math.sqrt(i / n) * ancho * 0.4, h = H * r(0.72, 1.05), q = 0.1 + 0.42 * Math.sqrt(i / n)
    const p = [V(Math.cos(a) * d, 0, Math.sin(a) * d), V(Math.cos(a) * (d + q * 0.25), h * 0.5, Math.sin(a) * (d + q * 0.25)), V(Math.cos(a) * (d + q), h, Math.sin(a) * (d + q))]
    tallos.push(tallo(p, 0.009, 0.006, 4, 0.5))
    flor.push(poner(esp, p[2].x, p[2].y - 0.06, p[2].z, 0, a, -q * 0.5, r(1.0, 1.5)))
  }
  const hj = hoja({ L: 0.55, W: 0.022, dobla: 0.5, pliegue: 0.2, nv: 4, base: 0.3 })
  for (let i = 0; i < n * 2; i++) tallos.push(poner(hj, r(-0.15, 0.15) * ancho, 0, r(-0.15, 0.15) * ancho, r(0.15, 0.95), i * 2.4, 0, r(0.7, 1.5)))
  return { tallos: unir(tallos), flor: unir(flor) }
}

export function pasto(sem, H = 1.2, n = 90, ancho = 0.35) {
  const r = azar(sem), l = []
  for (let i = 0; i < n; i++) l.push(poner(hoja({ L: H * r(0.6, 1.1), W: 0.016, dobla: r(0.5, 1.6), pliegue: 0.2, nv: 6, base: 0.3 }), r(-ancho, ancho) * 0.5, 0, r(-ancho, ancho) * 0.5, r(0.02, 0.5), i * 2.4, 0))
  return unir(l)
}

// Ramas que caen llenas de brácteas.
export function bugambilia(sem, H = 3, n = 13) {
  const r = azar(sem), tallos = [], flor = [], bra = hoja({ L: 0.2, W: 0.085, dobla: 0.9, pliegue: 0.5, perfil: 'ancha', nv: 3, nu: 2, base: 0.62 }), ho = hoja({ L: 0.24, W: 0.07, dobla: 0.6, pliegue: 0.4, nv: 4, nu: 2, base: 0.4 })
  const trio = unir([0, 1, 2].map(k => poner(bra, 0, 0, 0, 0.75, k * 2.094, 0)))
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + r(-0.3, 0.3), al = H * r(0.55, 1), fu = H * r(0.16, 0.42), x = Math.cos(a), z = Math.sin(a)
    const pts = [V(x * 0.05, 0, z * 0.05), V(x * fu * 0.25, al * 0.55, z * fu * 0.25), V(x * fu * 0.7, al * 0.97, z * fu * 0.7), V(x * fu * 1.25, al * 0.82, z * fu * 1.25)]
    tallos.push(tallo(pts, 0.035, 0.012, 5, 0.5)); const c = new T.CatmullRomCurve3(pts), m = Math.round(16 + H * 9)
    for (let k = 0; k < m; k++) {
      const t = 0.3 + 0.7 * Math.pow(k / m, 0.8), p = c.getPoint(t), d = 0.2 * H / 3 * (0.6 + 0.6 * t), g = k % 5 ? trio : ho
      ;(k % 5 ? flor : tallos).push(poner(g, p.x + r(-d, d), p.y + r(-d, d) * 0.8, p.z + r(-d, d), r(-0.9, 0.9), r(0, 6.28), r(-0.9, 0.9), r(0.7, 1.15)))
    }
  }
  return { tallos: unir(tallos), flor: unir(flor) }
}

// Lienzo para texturas: en la página o en un worker (sin document).
export const lienzoNuevo = () => typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas')
