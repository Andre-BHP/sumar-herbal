// El mismo frasco, estudio y cámara con los que se hizo la imagen (muestras/_fuente/patio/retrato.js): por eso no brinca al cambiar.
import { WebGLRenderer, NeutralToneMapping, Scene, Color, Mesh, PlaneGeometry, MeshBasicMaterial, DoubleSide, PMREMGenerator, DirectionalLight, HemisphereLight, PerspectiveCamera, Group, Matrix4, WebGLRenderTarget, ShaderMaterial, OrthographicCamera, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, Vector2, NoToneMapping } from 'three'
import { frasco, materiales, etiqueta } from '../../../web/src/patio/frascos.js'
import { PRODUCTOS } from '../../../web/src/patio/datos.js'
const FRENTE = 0.16, TOPE = 1.13                       // sin foto de la parte de atrás el giro se detiene a 65 grados
const LOGO = new URL('../../web/public/img/marca/logo-192.webp', document.baseURI).href, LETRA = new URL('../../web/public/fuentes/archivo-var.woff2', document.baseURI).href
const rutas = window.GIRO_RUTAS || {}
const carga = (() => { let p; return () => p ||= Promise.all([(async () => { const i = new Image(); i.src = rutas.logo || LOGO; await i.decode(); return i })(), (async () => { const f = new FontFace('Archivo Etiqueta', `url(${rutas.letra || LETRA})`, { weight: '100 900', stretch: '62% 125%' }); document.fonts.add(await f.load()) })()]) })()

export const baja = () => carga()
export async function abre(caja, foto, { quieto = false, escala } = {}) {
  const p = PRODUCTOS.find(x => x.slug === caja.dataset.slug), [logo] = await carga()
  const cv = document.createElement('canvas'); cv.className = 'giro-lienzo'; cv.setAttribute('aria-hidden', 'true')
  const r = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: !!escala })
  r.toneMapping = NeutralToneMapping; r.toneMappingExposure = 1.05; r.setClearColor(0, 0); r.autoClear = false
  const e = new Scene(), cuarto = new Scene(); cuarto.background = new Color(0.55, 0.52, 0.5)
  const luz = (w, h, x, y, z, k, c = 0xffffff) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); cuarto.add(m) }
  luz(2.2, 9, -6, 2, 4, 11, 0xfff0dc); luz(1.1, 9, 6, 1, 3, 5); luz(8, 8, 0, 9, 0, 2.4)
  const pm = new PMREMGenerator(r), env = pm.fromScene(cuarto, 0.02); pm.dispose(); e.environment = env.texture; e.environmentIntensity = 0.55
  const sol = new DirectionalLight(0xfff0da, 2.5); sol.position.set(-5, 7, 8); e.add(sol, new HemisphereLight(0xffffff, 0xffd9c0, 0.9))
  const cam = new PerspectiveCamera(17, 0.75, 1, 60); cam.position.set(0, 2.6, 13); cam.lookAt(0, 1.52, 0)
  const mats = materiales(env.texture), f = frasco(p.tipo, mats); f.userData.etiqueta.map = etiqueta(p, f.userData.aspecto, logo); const eje = new Group(); eje.add(f); e.add(eje)

  // La sombra es el mismo frasco aplastado contra el papel: lo opaco tapa, el vidrio deja pasar la luz teñida. Se dibuja chica y se desenfoca.
  const S = new Scene(), sg = new Group(), tinte = (c, o) => Object.assign(new MeshBasicMaterial({ color: c, side: DoubleSide, depthTest: false, depthWrite: false }), { orden: o }); sg.matrixAutoUpdate = false; S.add(sg)
  const VID = tinte(0xff9a4a, 1), TAP = tinte(0x4f484c, 2), ETI = tinte(0x8c6450, 3)
  for (const m of f.children) { const n = m.material, t = n === f.userData.etiqueta ? ETI : n === mats.ambar || n === mats.liquido || n === mats.pipeta ? VID : TAP, o = new Mesh(m.geometry, t); o.renderOrder = t.orden; o.frustumCulled = false; if (n !== mats.liquido && n !== mats.pipeta) sg.add(o) }
  const rt = new WebGLRenderTarget(4, 4), plano = new ShaderMaterial({
    uniforms: { t: { value: rt.texture }, q: { value: new Vector2() }, hoja: { value: new Color(caja.dataset.hoja || '#eef0ed') }, f: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false, transparent: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D t;uniform vec2 q;uniform vec3 hoja;uniform float f;varying vec2 u;
      void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<56;i++){float k=(float(i)+.5)/56.,a=float(i)*2.39996;float g=exp(-2.2*k);s+=texture2D(t,u+vec2(cos(a),sin(a))*sqrt(k)*q).rgb*g;w+=g;}s/=w;
      s=mix(vec3(1.),s,.62*f);float m=min(s.r,min(s.g,s.b));gl_FragColor=vec4(pow((s-m)*pow(hoja,vec3(2.2))*1.1,vec3(1./2.2))*.55,1.-m);}` })
  const suelo = new Scene(), pl = new Mesh(new PlaneGeometry(2, 2), plano), orto = new OrthographicCamera(-1, 1, 1, -1, 0, 1); pl.frustumCulled = false; suelo.add(pl)
  const CORTE = new Matrix4().set(1, 0, 0.42, 0.34, 0, 1, -0.30, -0.22, 0, 0, 0.001, -0.7, 0, 0, 0, 1)

  // zoom 1 = exactamente la imagen. El lienzo ocupa toda la lámina para que al acercarse no se corte.
  let z = 1, zm = 1, a = 0, am = 0, vel = 0, lado = 0, mano = false, pinta = 0, antes = 0, viva = true, W = 0, H = 0, caro = 0, dpr = escala || Math.min(devicePixelRatio, 2)
  const mide = () => {
    const C = caja.getBoundingClientRect(), F = { x: foto.offsetLeft, y: foto.offsetTop, w: foto.offsetWidth, h: foto.offsetHeight }
    W = Math.round(C.width); H = Math.round(C.height); r.setPixelRatio(dpr); r.setSize(W, H, false); rt.setSize(Math.ceil(W / 2), Math.ceil(H / 2)); mide.F = F; despierta()
  }
  const dibuja = () => {
    const F = mide.F, baja = (z - 1) * 0.135 * F.h, lim = F.h * 0.012 * z
    eje.rotation.set(0, FRENTE + a, lado); eje.updateMatrixWorld(true); sg.matrix.multiplyMatrices(CORTE, eje.matrixWorld)
    cam.aspect = F.w / F.h; cam.zoom = z; cam.setViewOffset(F.w, F.h, -F.x, -F.y + baja, W, H)
    plano.uniforms.q.value.set(lim * 5.2 / W, lim * 5.2 / H)
    r.toneMapping = NoToneMapping; r.setRenderTarget(rt); r.setClearColor(0xffffff, 1); r.clear(); r.render(S, cam); r.setRenderTarget(null); r.setClearColor(0, 0); r.clear(); r.render(suelo, orto); r.toneMapping = NeutralToneMapping; r.render(e, cam)
  }
  const cuadro = t => {
    pinta = 0; if (!viva) return
    const d = Math.min(0.05, antes ? (t - antes) / 1000 : 0.016); antes = t
    if (!mano && !quieto) { am += vel * d; vel *= Math.exp(-d * 5.2) } else if (quieto) vel = 0
    if (!mano) { const pas = Math.abs(am) - TOPE; if (pas > 0) { am -= Math.sign(am) * pas * (quieto ? 1 : 1 - Math.exp(-d * 14)); vel *= Math.exp(-d * 20) } }
    const k = quieto ? 1 : 1 - Math.exp(-d * 18), g = a; a += (am - a) * k; z += (zm - z) * (quieto ? 1 : 1 - Math.exp(-d * 12))
    const inc = quieto ? 0 : Math.max(-0.05, Math.min(0.05, (a - g) / Math.max(d, 0.004) * -0.014)); lado += (inc - lado) * (quieto ? 1 : 1 - Math.exp(-d * 9))
    dibuja()
    // si el equipo no alcanza, primero baja la nitidez; no se congela
    if (!escala && d > 0.03 && ++caro > 12 && dpr > 1) { dpr = Math.max(1, dpr * 0.75); caro = 0; mide() }
    if (mano || Math.abs(vel) > 0.002 || Math.abs(am - a) > 5e-4 || Math.abs(zm - z) > 1e-3 || Math.abs(lado) > 4e-4 || Math.abs(am) > TOPE + 1e-3) despierta(); else antes = 0
  }
  const despierta = () => { if (!pinta && viva && visible) pinta = requestAnimationFrame(cuadro) }
  let visible = true
  const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) despierta(); else { cancelAnimationFrame(pinta); pinta = 0; antes = 0 } }); io.observe(caja)
  const ro = new ResizeObserver(mide)
  mide(); await r.compileAsync(e, cam); dibuja(); ro.observe(caja)
  foto.after(cv); foto.style.visibility = 'hidden'
  let tg = 0
  return {
    tipo: '3d', toma() { mano = true; vel = 0; despierta() },
    gira(d, paso) {
      const t = performance.now(), pas = Math.abs(am) - TOPE; if (pas > 0 && Math.sign(d) === Math.sign(am)) d *= Math.max(0.05, 0.35 - pas * 1.6)
      am += d; if (paso) { am = Math.max(-TOPE, Math.min(TOPE, am)) } else { const dt = Math.max(8, t - tg) / 1000; vel = vel * 0.5 + Math.max(-7, Math.min(7, d / dt)) * 0.5; tg = t } despierta()
    },
    suelta() { mano = false; if (performance.now() - tg > 90) vel = 0; despierta() },
    acerca(k) { zm = Math.max(1, Math.min(2.8, zm * k)); despierta() }, cambia() { zm = zm > 1.3 ? 1 : 2.4; despierta() },
    get zoom() { return zm }, get angulo() { return a }, cuadro: dibuja, lienzo: cv, info: () => ({ ...r.info.render, memoria: r.info.memory, dpr }),
    cierra() {
      viva = false; cancelAnimationFrame(pinta); io.disconnect(); ro.disconnect(); foto.style.visibility = ''; cv.remove()
      for (const s of [e, S, suelo, cuarto]) s.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) m?.dispose?.() }); f.userData.etiqueta.map?.dispose(); env.dispose(); rt.dispose(); r.dispose(); r.forceContextLoss()
    },
  }
}
