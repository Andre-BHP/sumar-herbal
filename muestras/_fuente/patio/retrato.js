// Retratos de los 28 productos sobre transparente, con el mismo material y sol del patio.
import * as T from 'three'
import { frasco, materiales, etiqueta } from './frascos.js'
import { PRODUCTOS } from './datos.js'
window.retratos = async logo => {
  const cv = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(900, 1200, false)
  r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0)
  const e = new T.Scene(), cuarto = new T.Scene(); cuarto.background = new T.Color(0.55, 0.52, 0.5)
  const luz = (w, h, x, y, z, k, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); cuarto.add(m) }
  luz(2.2, 9, -6, 2, 4, 11, 0xfff0dc); luz(1.1, 9, 6, 1, 3, 5); luz(8, 8, 0, 9, 0, 2.4)
  const env = new T.PMREMGenerator(r).fromScene(cuarto, 0.02).texture; e.environment = env; e.environmentIntensity = 0.55
  const sol = new T.DirectionalLight(0xfff0da, 2.5); sol.position.set(-5, 7, 8); e.add(sol, new T.HemisphereLight(0xffffff, 0xffd9c0, 0.9))
  const cam = new T.PerspectiveCamera(17, 0.75, 1, 60); cam.position.set(0, 2.6, 13); cam.lookAt(0, 1.52, 0)
  const mats = materiales(env), sal = {}
  for (const p of PRODUCTOS) { const f = frasco(p.tipo, mats); f.userData.etiqueta.map = etiqueta(p, f.userData.aspecto, logo); f.rotation.y = 0.16; e.add(f); r.render(e, cam); sal[p.slug] = cv.toDataURL('image/png'); e.remove(f) }
  return sal
}
