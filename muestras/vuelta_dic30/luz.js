// Arma la escena; la pinta trazador.cs
const V3 = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((x) => Math.pow(x / 255, 2.2)) }
export class Escena {
  constructor() { this.p = []; this.tx = [] }
  add(...f) { this.p.push(f); return this }
  // m: 1 aplanado, 2 loseta (k = lado), 3 agua, 4 madera, 5 foto, 6 barniz, 8 hoja, 0 liso
  caja(x, y, z, w, h, d, c, { m = 1, r = 0, k = .6, v = 0 } = {}) { return this.add(0, m, v, r, x, y, z, 0, w / 2, h / 2, d / 2, 0, ...V3(c), k) }
  cil(x, y, z, r, h, c, { m = 0, tapa = 0, v = 0, costilla = 0 } = {}) { return this.add(1, m, v, 0, x, y + h / 2, z, 0, r, h / 2, tapa, costilla, ...V3(c), 1) }
  bola(x, y, z, r, c, { m = 1, sy = 1 } = {}) { return this.add(2, m, 0, 0, x, y, z, 0, r, sy, 0, 0, ...V3(c), 1) }
  // lámina: centro, medio vector a lo ancho, medio vector a lo alto
  lam(c, u, v, t, { m = 8, ve = 0, tono = [1, 1, 1] } = {}) { return this.add(3, m, ve, v[2], ...c, v[0], ...u, v[1], ...tono, t + .01) }
  grupo(c, r, f) { const i = this.p.length; this.p.push(null); f(); this.p[i] = [9, 0, 0, 0, ...c, 0, r, this.p.length - i - 1, 0, 0, 0, 0, 0, 0]; return this }
  textura(cv) { this.tx.push(cv); return this.tx.length - 1 }
  // muro con puerta: x local desde la orilla izquierda
  muro(x, z, rot, w, h, g, c, p, o = {}) {
    const q = (lx, ly, ww, hh) => this.caja(x + Math.cos(rot) * lx, ly, z - Math.sin(rot) * lx, ww, hh, g, c, { r: rot, ...o })
    if (!p) return q(w / 2, h / 2, w, h)
    q(p.x / 2, h / 2, p.x, h); q((p.x + p.w + w) / 2, h / 2, w - p.x - p.w, h); q(p.x + p.w / 2, (h + p.h) / 2, p.w, h - p.h); return this
  }
  foto(img, x, y, z, h, cam, { ancho = img.width / img.height, r = .5, c = '#6b2a20', tono } = {}) {
    const t = img._t ??= this.textura(img), w = h * ancho, d = [cam[0] - x, cam[2] - z], l = Math.hypot(...d), n = [d[0] / l, d[1] / l]
    this.cil(x, y, z, w * r * .92, h * .97, c, { v: 2 })
    return this.lam([x + n[0] * w * r * .95, y + h / 2, z + n[1] * w * r * .95], [n[1] * w / 2, 0, -n[0] * w / 2], [0, h / 2, 0], t, { m: 5, ve: 1, tono: tono ?? [1.06, 1.06, 1.06] })
  }
}
export function guion(W, H, e, { cam, mira, fov, shift = [0, 0], sol, solc = [4.6, 3.75, 2.75], cielo = ['#3f86c9', '#bfe0ea'], cieloK = 1, ex = .74 }) {
  const c = [W, H, ...cam, ...mira, fov, ...shift, ...sol, ...solc, ...V3(cielo[0]).map((x) => x * cieloK), ...V3(cielo[1]).map((x) => x * cieloK), ex]
  const png = (im) => { if (im.toDataURL) return im.toDataURL('image/png'); const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; k.getContext('2d').drawImage(im, 0, 0); return k.toDataURL('image/png') }
  return { c: c.join(' '), p: e.p.map((x) => x.join(' ')), t: e.tx.map(png) }
}
