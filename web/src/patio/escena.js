// Copia de muestras/_fuente/patio/escena.js hecha por scripts/patio.py (con destruir()).
// El patio: cuartos a cielo abierto, uno por línea, en torno a una cruz de muros.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as PL from './plantas.js'
import { frasco, materiales, superficies, etiqueta } from './frascos.js'

const P = Math.PI, RAD = 11, GRUESO = 0.62, zB = 5.9
const mezcla = (a, b, t) => a + (b - a) * t
const suave = t => t * t * (3 - 2 * t)

// Marcas para medir el arranque (scripts/medir/entrada.mjs).
const marca = n => performance.mark('patio:' + n)
// Cede el hilo si ya se usaron 8 ms, para que la página siga respondiendo mientras se arma el patio.
let ultimo = 0
// Mientras la persona desplaza, el armado no le manda nada nuevo a la tarjeta de video: la página la necesita entera.
// Se ve la imagen fija del patio y el 3D sigue armándose en cuanto se detiene (lo avisa puente.ts).
let mueve = false
export const desplaza = si => { mueve = si }
const calma = async () => { while (mueve) await new Promise(r => setTimeout(r, 50)) }
const respiro = async () => {
  if (mueve) await calma()
  else if (performance.now() - ultimo < 8) return
  await (globalThis.scheduler?.yield ? scheduler.yield() : new Promise(r => setTimeout(r)))
  ultimo = performance.now()
}

// Espera, sin detener la página, a que la tarjeta de video termine lo pendiente. Una consulta síncrona (uniformes,
// cambio de tamaño) con la cola llena congela la página hasta que se vacía.
const gpuLibre = async renderer => {
  const gl = renderer.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush()
  for (let k = 0; f && k < 500 && !gl.isContextLost(); k++) {
    await new Promise(r => setTimeout(r, 4)); const e = gl.clientWaitSync(f, 0, 0)
    if (e === gl.ALREADY_SIGNALED || e === gl.CONDITION_SATISFIED || e === gl.WAIT_FAILED) break
  }
  gl.deleteSync(f); await calma(); ultimo = performance.now()
}
// La primera consulta de uniformes de cada programa es síncrona: se hace una por una, con la cola vacía.
const alista = async renderer => { await gpuLibre(renderer); for (const p of [...renderer.info.programs]) { p.getUniforms(); p.getAttributes(); await respiro() } }

// Ruido de valor en capas, el mismo de aplanado() y manchas(), con las posiciones ya calculadas por columna.
async function ruido(N, defs, r) {
  const v = new Float64Array(N * N)
  const capas = defs.map(([q, a]) => [q, a, new Float32Array(q * q).map(() => r())])
  for (const [q, a, g] of capas) {
    await respiro(); const i0 = new Uint16Array(N), i1 = new Uint16Array(N), f = new Float64Array(N)
    for (let x = 0; x < N; x++) { const u = x / N * q, i = Math.floor(u); i0[x] = i % q; i1[x] = (i + 1) % q; f[x] = suave(u - i) }
    for (let y = 0; y < N; y++) {
      const A = i0[y] * q, B = i1[y] * q, fw = f[y]
      for (let x = 0; x < N; x++) { const p = i0[x], s = i1[x], fu = f[x]; v[y * N + x] += a * mezcla(mezcla(g[A + p], g[A + s], fu), mezcla(g[B + p], g[B + s], fu), fw) }
    }
  }
  return v
}

async function entorno(renderer) {
  const s = new T.Scene(); s.background = new T.Color(0.5, 0.47, 0.45)
  const luz = (w, h, x, y, z, k, c = 0xffffff) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  luz(2.2, 9, 6, 2, 4, 11, 0xfff0dc); luz(1.1, 9, -6, 1, 3, 5); luz(12, 12, 0, 9, 0, 2.2, 0xd6e6ff); luz(3, 5, -3, 2, -7, 3, 0xffd9b0); luz(14, 3, 0, 0.5, -9, 1.6, 0xffc9a0)
  const suelo = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ color: 0x5a3a2c })); suelo.rotation.x = -P / 2; suelo.position.y = -3; s.add(suelo)
  const pm = new T.PMREMGenerator(renderer)
  // Los materiales del filtro son internos de three (versión fija en package.json); si cambian, se compila como antes.
  if (pm._setSize && pm._allocateTargets) {
    pm._setSize(256); const prueba = pm._allocateTargets(), g = new T.Group(), c = new T.PerspectiveCamera()
    // Con la geometría del propio filtro: sus atributos cambian el programa.
    for (const m of [pm._ggxMaterial, pm._blurMaterial]) if (m && pm._lodMeshes[0]) g.add(new T.Mesh(pm._lodMeshes[0].geometry, m))
    g.add(new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ name: 'PMREM.Background', side: T.BackSide, depthWrite: false, depthTest: false })))
    renderer.setRenderTarget(prueba); const listos = [renderer.compileAsync(g, c), renderer.compileAsync(s, c)]; renderer.setRenderTarget(null)
    await Promise.all(listos); await alista(renderer); prueba.dispose()
  }
  const r = pm.fromScene(s, 0.02).texture; pm.dispose(); return r
}

// Aplanado: relieve de llana, por ruido.
async function aplanado() {
  const N = 512, cv = PL.lienzoNuevo(); cv.width = cv.height = N
  const c = cv.getContext('2d'), im = c.createImageData(N, N), ru = await ruido(N, [[4, 0.35], [11, 0.3], [32, 0.2], [128, 0.22]], PL.azar(7))
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = ru[y * N + x], k = (y * N + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = Math.min(255, v * 240); im.data[k + 3] = 255
  }
  c.putImageData(im, 0, 0)
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t
}


// Manchas de tono del aplanado: el sol no deja ningún muro parejo.
async function manchas() {
  const N = 256, cv = PL.lienzoNuevo(); cv.width = cv.height = N
  const c = cv.getContext('2d'), im = c.createImageData(N, N), ru = await ruido(N, [[3, 0.55], [7, 0.3], [19, 0.15]], PL.azar(11))
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = ru[y * N + x], k = (y * N + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 214 + v * 41; im.data[k + 3] = 255
  }
  c.putImageData(im, 0, 0)
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return t
}

// Piso de losas de cantera, 8 por lado en cada repetición, con junta y poro.
function losas() {
  const N = 1024, L = N / 8, cv = PL.lienzoNuevo(); cv.width = cv.height = N
  const c = cv.getContext('2d'), r = PL.azar(5)
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const g = 222 + (r() - 0.5) * 30; c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(i * L, j * L, L, L)
    for (let k = 0; k < 140; k++) { const s = 238 + (r() - 0.5) * 60; c.fillStyle = `rgba(${s},${s},${s},.35)`; c.fillRect(i * L + r() * L, j * L + r() * L, 1 + r() * 2.5, 1 + r() * 2.5) }
  }
  c.fillStyle = 'rgb(150,150,150)'; for (let k = 0; k <= 8; k++) { c.fillRect(k * L - 2, 0, 4, N); c.fillRect(0, k * L - 2, N, 4) }
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t
}

const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const OCLUSION = `
precision highp float; varying vec2 v; uniform sampler2D prof; uniform vec2 px; uniform float cerca,lejos,tanf,asp;
float z(vec2 p){float d=texture2D(prof,p).x;return cerca*lejos/(lejos-d*(lejos-cerca));}
vec3 pos(vec2 p){float d=z(p);return vec3((p*2.-1.)*vec2(asp,1.)*tanf*d,-d);}
float az(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  vec3 p=pos(v); if(-p.z>lejos*.9){gl_FragColor=vec4(1.);return;}
  vec3 a=pos(v+vec2(px.x,0.))-p,b=p-pos(v-vec2(px.x,0.)),c=pos(v+vec2(0.,px.y))-p,d=p-pos(v-vec2(0.,px.y));
  vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d,n=normalize(cross(dx,dy));
  float R=.95,r0=R/(-p.z*tanf)*.5,o=0.,g=az(gl_FragCoord.xy)*6.283;
  for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,an=g+float(i)*2.39996;vec2 q=v+vec2(cos(an)/asp,sin(an))*r0*f;
    vec3 e=pos(q)-p;float l=length(e);o+=max(0.,dot(n,e/l)-.06)*smoothstep(R*1.3,0.,l);}
  gl_FragColor=vec4(vec3(clamp(1.-o/14.*2.5,0.,1.)),1.);
}`
const BLOQUE = `
precision highp float; varying vec2 v; uniform sampler2D prof; uniform float cerca,lejos,foco,apert;
float coc(float p){float d=cerca*lejos/(lejos-p*(lejos-cerca)),k=(d-foco)/d*apert;return abs(clamp(k>0.?max(0.,k*.62-.11):k*1.1,-1.,1.));}
void main(){ivec2 t=textureSize(prof,0),b=ivec2(gl_FragCoord.xy)*16;float a=1.,z=0.;
  for(int y=0;y<16;y++)for(int x=0;x<16;x++){float d=texelFetch(prof,min(b+ivec2(x,y),t-1),0).x;a=min(a,d);z=max(z,d);}
  gl_FragColor=vec4(ceil(max(coc(a),coc(z))*255.)/255.);
}`
const VECINOS = `
precision highp float; varying vec2 v; uniform sampler2D bloque; uniform int alcance;
void main(){ivec2 t=textureSize(bloque,0),b=ivec2(gl_FragCoord.xy);float m=0.;
  for(int y=-alcance;y<=alcance;y++)for(int x=-alcance;x<=alcance;x++)m=max(m,texelFetch(bloque,clamp(b+ivec2(x,y),ivec2(0),t-1),0).x);
  gl_FragColor=vec4(m);
}`
const FINAL = `
precision highp float; varying vec2 v; uniform sampler2D img,prof,ao; uniform vec2 px; uniform float cerca,lejos,foco,apert,asp,t,velo; uniform vec3 sol; uniform sampler2D tope;
float z(vec2 p){float d=texture2D(prof,p).x;return cerca*lejos/(lejos-d*(lejos-cerca));}
float az(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float coc(float d){float k=(d-foco)/d*apert;return clamp(k>0.?max(0.,k*.62-.11):k*1.1,-1.,1.);}
vec3 neutro(vec3 c){float s=.8-.04,d=.15,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float k=1.-s,n=1.-k*k/(p+k-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
vec3 toma(vec2 p){float o=0.;o+=texture2D(ao,p+px*vec2(1.,.5)).x+texture2D(ao,p+px*vec2(-1.,1.)).x+texture2D(ao,p+px*vec2(.5,-1.5)).x+texture2D(ao,p+px*vec2(-1.5,-1.)).x;o*=.25;
  vec3 c=min(texture2D(img,p).rgb,vec3(6.)); vec3 m=c/max(.001,max(c.r,max(c.g,c.b))); return c*mix(mix(m*.55,vec3(.1),.2),vec3(1.),o);}
vec3 una(vec2 p){float o=texture2D(ao,p).x;vec3 c=min(texture2D(img,p).rgb,vec3(6.));vec3 m=c/max(.001,max(c.r,max(c.g,c.b)));return c*mix(mix(m*.55,vec3(.1),.2),vec3(1.),o);}
void main(){
  float d0=z(v),c0=coc(d0); vec3 s=toma(v); float w=1.; float g=az(gl_FragCoord.xy)*6.283,mx=texelFetch(tope,ivec2(v*vec2(textureSize(prof,0)))/16,0).x,e=mix(.02,.12,smoothstep(.05,.5,mx)),R=min(1.,mx+e); int n=mx<.02?1:int(clamp(ceil(float(MUESTRAS)*R*R),min(10.,float(MUESTRAS)),float(MUESTRAS)));
  for(int i=1;i<n;i++){float f=sqrt(float(i)/float(n))*R; float a=g+float(i)*2.39996;vec2 q=v+vec2(cos(a)/asp,sin(a))*f*.022;
    float dq=z(q),cq=abs(coc(dq)); if(dq>d0)cq=min(cq,abs(c0)*1.5); float k=smoothstep(f-e,f+e,cq); if(dq<d0-.3)k*=smoothstep(0.,.06,cq); if(k>0.){s+=una(q)*k;w+=k;}}
  vec3 c=s/w;
  if(texture2D(prof,v).x>.99999)c*=mix(1.13,.9,v.y);
  float lu=dot(c,vec3(.2126,.7152,.0722));c*=mix(vec3(.965,.985,1.05),vec3(1.035,1.,.955),smoothstep(.04,.7,lu));
  vec2 u=v-.5; c*=1.-dot(u,u)*.28;
  c=neutro(c*1.04); c=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
  c+=(az(gl_FragCoord.xy+fract(t)*61.)-.5)*.022;
  gl_FragColor=vec4(mix(c,vec3(1.),velo),1.);
}`

// Contrario de un color para el tema oscuro (igual que oscuro.py): en OKLCH la luz se invierte y el tono gira 180 grados.
function contrario(hex) {
  const c = new T.Color(hex), l = (0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b) ** (1 / 3), m = (0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b) ** (1 / 3), s = (0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b) ** (1 / 3)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  const L2 = 0.17 + (1 - L) * 0.79, H = Math.atan2(B, A) + Math.PI
  for (let C = Math.hypot(A, B); C >= 0; C -= 0.002) {
    const a = C * Math.cos(H), b = C * Math.sin(H), x = (L2 + 0.3963377774 * a + 0.2158037573 * b) ** 3, y = (L2 - 0.1055613458 * a - 0.0638541728 * b) ** 3, z = (L2 - 0.0894841775 * a - 1.291485548 * b) ** 3
    const r = 4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, g = -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, bl = -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z
    if (r >= -1e-4 && g >= -1e-4 && bl >= -1e-4 && r <= 1.0001 && g <= 1.0001 && bl <= 1.0001) return new T.Color(Math.max(0, r), Math.max(0, g), Math.max(0, bl))
  }
  return new T.Color(L2, L2, L2)
}

export async function crearPatio({ lienzo, lineas, productos, logo, movil, quieto, oscuro, noche = false }) {
  // Viento: las hojas se mecen por vértice, más arriba más. aViento dice qué tan rígida es cada planta.
  const viento = { value: 0 }
  const conViento = m => {
    m.onBeforeCompile = sh => {
      sh.uniforms.uViento = viento
      sh.vertexShader = 'uniform float uViento;\nattribute float aViento;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec2 wp = modelMatrix[3].xz; float h = max(position.y, 0.), t = uViento;
          float racha = .55 + .45 * sin(t * .42 + wp.x * .18 - wp.y * .11);
          float k = aViento * racha * h * h / (1. + h) * .065;
          transformed.x += (sin(t * 1.6 + wp.x * .7 + position.y * .35) + .35 * sin(t * 3.7 + position.z * 1.3)) * k;
          transformed.z += cos(t * 1.25 + wp.y * .6 + position.y * .3) * k * .6;
          transformed.y -= k * k * .9;
          transformed.xz += sin(t * 6.3 + position.x * 9. + position.z * 7. + position.y * 5.) * .012 * aViento * h; }`)
    }
    m.customProgramCacheKey = () => 'viento'
    return m
  }
  const N = lineas.length, GIRO = P * 2 / N, MED = P / N // ángulo de cada cuarto y su mitad
  const renderer = new T.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true })
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.NoToneMapping; renderer.localClippingEnabled = true; renderer.transmissionResolutionScale = 0.5
  const escena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.5, 140)
  const envListo = entorno(renderer); escena.environmentIntensity = 0.34
  const fondo = new T.Color(lineas[0].cielo); escena.background = fondo.clone()
  const cieloDe = k => noche ? (k < 0 ? oscuro.raiz.cielo : oscuro.cielos[lineas[k].id]) : (k < 0 ? '#f6c9b4' : lineas[k].cielo)
  const sol = new T.DirectionalLight(0xfff0da, 3.5); sol.castShadow = true
  sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048); Object.assign(sol.shadow.camera, { left: -16.5, right: 16.5, top: 16.5, bottom: -16.5, near: 2, far: 70 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.025; sol.shadow.radius = 1.6; renderer.shadowMap.autoUpdate = false
  escena.add(sol, sol.target)
  const cielo = new T.HemisphereLight(0xdfe9ff, 0xffd9c0, 0.8); escena.add(cielo)
  const memo = new Map(), muroDe = (p, c) => { const h = p.muro || c.l.muro; if (!noche) return new T.Color(h); if (!memo.has(h)) memo.set(h, contrario(h)); return memo.get(h) }
  let ponLuz = () => {}; const BLANCO = new T.Color(0xffffff)

  marca('piezas'); await respiro(); const relieve = await aplanado(), relM = relieve.clone(); await respiro(); const tono = await manchas(); await respiro(); const piedra = losas(); await respiro(); await superficies(respiro); await respiro(); relM.repeat.set(0.16, 0.16)
  const muroMat = c => { const m = new T.MeshStandardMaterial({ color: c, map: tono, roughness: 1, bumpMap: relieve, bumpScale: 1.1, envMapIntensity: 0.6 }); return m }

  // Cajas con UV en metros para que el aplanado tenga una sola escala.
  const caja = (w, h, d) => { const g = new T.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)) > 0.5, ay = Math.abs(n.getY(i)) > 0.5; u.setXY(i, (ax ? p.getZ(i) : p.getX(i)) * 0.16, (ay ? p.getZ(i) : p.getY(i)) * 0.16) } return g }

  const cuartos = lineas.map((l, i) => {
    const g = new T.Group(), az = MED + i * GIRO; g.rotation.y = az; escena.add(g)
    const base = new T.Color(l.muro), hsl = {}; base.getHSL(hsl)
    const c = { l, g, az, color: base.clone(), meta: base.clone(), pinta: [], plantas: [] }
    const mat = (dh, ds, dl, hacer) => { const m = hacer(); c.pinta.push({ m, dh, ds, dl }); return m }
    c.muro = mat(0, 0, 0, () => muroMat(0xffffff)); c.piso = mat(0, -0.06, -0.02, () => { const m = muroMat(0xffffff); m.map = piedra; m.bumpMap = piedra; m.bumpScale = 0.6; m.roughness = 0.82; m.roughnessMap = null; return m }); c.canto = mat(0, 0, 0.03, () => muroMat(0xffffff))
    const verde = () => conViento(new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, side: T.DoubleSide, envMapIntensity: 0.9 }))
    // recorte contra los dos muros: ninguna hoja los atraviesa
    const n1 = new T.Vector3(Math.cos(az - MED), 0, -Math.sin(az - MED)), n2 = new T.Vector3(-Math.cos(az + MED), 0, Math.sin(az + MED))
    const planos = [new T.Plane(n1, -GRUESO / 2), new T.Plane(n2, -GRUESO / 2)], hojaM = () => { const m = verde(); m.clippingPlanes = planos; m.clipShadows = true; return m }
    c.hojaA = mat(l.ha ?? 0.006, 0, l.la ?? -0.07, hojaM); c.hojaB = mat(l.hb ?? -0.01, -0.04, l.lb ?? 0.0, hojaM); c.flor = mat(l.hf ?? 0.008, 0.05, 0.12, hojaM)
    // rebote de color
    const reb = new T.PointLight(base, 15, 16, 1.1); reb.position.set(0.4, 3.4, 9.6); g.add(reb); c.reb = reb
    const lampara = new T.SpotLight(0xfff1df, 0, 22, 0.62, 0.75, 1.15); lampara.position.set(0, 8.4, zB + 3.4); lampara.target.position.set(0, 0.6, zB - 1.2); g.add(lampara, lampara.target); c.lampara = lampara
    return c
  })

  // Piso: disco en cuñas, con escalón.
  cuartos.forEach(c => {
    const hace = (r, y, h, m) => { const s = new T.CylinderGeometry(r, r, h, 40, 1, false, -MED, GIRO), p = s.attributes.position, u = s.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.16, p.getZ(i) * 0.16 + p.getY(i) * 0.16); const o = new T.Mesh(s, m); o.position.y = y - h / 2; o.receiveShadow = true; o.castShadow = true; c.g.add(o) }
    hace(RAD + 1.0, 0, 0.5, c.piso); hace(RAD + 2.1, -0.26, 0.5, c.canto)
  })
  // Muros: el brazo k separa el cuarto k-1 (cara +) del cuarto k.
  const cajaMuro = (k, desde, hasta, y0, y1) => {
    const a = cuartos[(k + N - 1) % N], b = cuartos[k], L = hasta - desde, h = y1 - y0, w = GRUESO / 2
    for (const [q, lado] of [[a, -1], [b, 1]]) {
      const o = new T.Mesh(caja(w, h, L), q.muro), g = new T.Group(); g.rotation.y = k * GIRO
      o.position.set(lado * w / 2, (y0 + y1) / 2, (desde + hasta) / 2); o.castShadow = o.receiveShadow = true; g.add(o); escena.add(g)
    }
  }
  const H = [6.4, 5.4, 6.8, 7.2, 5.8]
  cajaMuro(0, 0, 8.5, 0, H[0]); cajaMuro(0, 8.5, 10.1, 3.1, H[0]); cajaMuro(0, 10.1, RAD, 0, H[0])          // puerta
  cajaMuro(1, 0, RAD, 0, 1.4); cajaMuro(1, 0, 8.5, 1.4, H[1]); cajaMuro(1, 8.5, 10, 3.0, H[1]); cajaMuro(1, 10, RAD, 1.4, H[1])  // ventana
  cajaMuro(2, 0, 8, 0, H[2]); cajaMuro(2, 8, RAD, 0, 0.8); for (let i = 0; i < 6; i++) { cajaMuro(2, 8.36 + i * 0.5, 8.5 + i * 0.5, 0.8, 4.9); cajaMuro(2, 8, RAD, 1.35 + i * 0.68, 1.49 + i * 0.68) } // celosía
  cajaMuro(3, 0, 7.8, 0, H[3]); cajaMuro(3, 7.8, 8.9, 0, 4.9); cajaMuro(3, 8.9, 10, 0, 3.2); cajaMuro(3, 10, RAD, 0, 1.6)        // escalonado
  cajaMuro(4, 0, 8.2, 0, H[4]); cajaMuro(4, 8.2, 8.7, 0, 0.6); cajaMuro(4, 8.7, 9.3, 0, H[4]); cajaMuro(4, 9.3, 9.8, 0, 0.6); cajaMuro(4, 9.8, RAD, 0, H[4]) // ranuras

  // Suelo exterior: solo recibe sombra.
  const exterior = new T.Mesh(new T.PlaneGeometry(120, 120), new T.ShadowMaterial({ color: 0x3a1430, opacity: 0.34 })); exterior.rotation.x = -P / 2; exterior.position.y = -0.76; exterior.receiveShadow = true; escena.add(exterior)

  marca('reflejos'); const env = await envListo; marca('frascos'); escena.environment = env
  const mats = materiales(env, !movil)
  ponLuz = () => {
    sol.color.set(noche ? 0xb9cdff : 0xfff0da); sol.intensity = noche ? 0.75 : 3.5
    cielo.color.set(noche ? 0x5d74b8 : 0xdfe9ff); cielo.groundColor.set(noche ? 0x2c2236 : 0xf4e6dc); cielo.intensity = noche ? 0.3 : 0.8
    escena.environmentIntensity = noche ? 0.1 : 0.34; exterior.material.color.set(noche ? 0x000008 : 0x3a1430); exterior.material.opacity = noche ? 0.5 : 0.34
    cuartos.forEach(c => { c.lampara.intensity = noche ? 110 : 0; c.reb.intensity = noche ? 4 : 11 })
  }
  ponLuz()
  const planta = (c, geo, m, x, z, s = 1, ry = 0, vaiven = 1) => { if (!geo.attributes.aViento) geo.setAttribute('aViento', new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(Math.min(1, vaiven) / s), 1)); const o = new T.Mesh(geo, m); z = z * 1.15 + 0.5; o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(s); o.castShadow = o.receiveShadow = true; c.g.add(o); c.plantas.push({ o, f: x * 1.7 + z, v: vaiven, ry }); return o }
  // Las plantas van al fondo y a las orillas: el centro es del graderío.
  const pon = (c, geo, m, x, z, s = 1, ry = 0, vaiven = 1) => planta(c, geo, m, x, (z - 0.5) / 1.15, s, ry, vaiven)
  {
    const [a, b, q, d, e] = cuartos
    // Microdosis: órganos, nopal y agave.
    pon(a, PL.organo(3, 8, 4.1), a.hojaA, -0.35, 1.5, 1.05, 0, 0.1); pon(a, PL.organo(9, 5, 1.7), a.hojaB, 0.75, 1.9, 1.15, 1, 0.1); const ag = PL.agave(2, 1.45)
    pon(a, PL.nopal(5, 1.0), a.hojaB, -3.8, 7.4, 0.92, 0.75, 0.3); pon(a, ag, a.hojaA, 3.9, 7.6, 0.8, 0, 0.2); pon(a, ag, a.hojaA, -5.0, 9.4, 1.05, 2, 0.2); pon(a, ag, a.hojaB, 5.1, 9.7, 0.85, 3, 0.2)
    await respiro()
    // Tinturas: palmas, plátano y helecho.
    const pa = PL.palma(4, 2.5, 11, 1.9), he = PL.palma(8, 1.5, 12, 0), pl = PL.platano(6, 2.9, 8)
    pon(b, pa, b.hojaA, -0.2, 1.5, 1.0, 0); pon(b, pl, b.hojaB, 0.7, 1.9, 0.6, 1)
    pon(b, he, b.hojaB, -3.8, 7.4, 0.8, 2); pon(b, he, b.hojaA, 3.9, 7.6, 0.75, 0.5); pon(b, pl, b.hojaA, -5.0, 9.4, 0.62, 2.4); pon(b, he, b.hojaB, 5.1, 9.7, 0.95, 4)
    await respiro()
    // Cuidado personal: bugambilia y pasto.
    const bu = PL.bugambilia(5, 3.5, 15), bc = PL.bugambilia(9, 1.7, 11), pq = PL.pasto(9, 1.1, 80, 0.4)
    const bug = (g, x, z, s, r) => { pon(q, g.tallos, q.hojaA, x, z, s, r, 0.5); pon(q, g.flor, q.flor, x, z, s, r, 0.5) }
    bug(bu, -0.2, 1.5, 1.05, 0); bug(bc, -3.8, 7.4, 0.85, 1); bug(bc, 3.9, 7.6, 0.75, 3); bug(bc, -5.0, 9.4, 1.0, 4); pon(q, pq, q.hojaB, 5.1, 9.7, 0.9, 0); pon(q, pq, q.hojaB, -2.6, 9.0, 0.7, 2)
    await respiro()
    // CBD: cáñamo.
    const c1 = PL.canamo(2, 3.4), c2 = PL.canamo(7, 2.4)
    pon(d, c1, d.hojaA, -0.2, 1.5, 1.0, 0); pon(d, c2, d.hojaB, -3.8, 7.4, 0.72, 2); pon(d, c2, d.hojaA, 3.9, 7.6, 0.62, 3); pon(d, c2, d.hojaA, -5.0, 9.4, 1.0, 5); pon(d, c2, d.hojaB, 5.1, 9.7, 0.8, 0.6)
    await respiro()
    // Aromaterapia: lavanda y pasto.
    const l1 = PL.lavanda(3, 1.9, 70, 0.7), l2 = PL.lavanda(8, 1.35, 54, 0.6), pt = PL.pasto(4, 1.7, 110, 0.5)
    const lav = (g, x, z, s, r) => { pon(e, g.tallos, e.hojaA, x, z, s, r); pon(e, g.flor, e.flor, x, z, s, r) }
    lav(l1, -0.2, 1.6, 1.35, 0); lav(l2, -3.8, 7.4, 0.9, 1); lav(l2, 3.9, 7.6, 0.85, 4); lav(l2, -5.0, 9.4, 1.2, 1); lav(l2, 5.1, 9.7, 0.95, 2); pon(e, pt, e.hojaB, -2.6, 9.0, 0.7, 0)
  }

  // Pedestal, frasco y rótulo pintado en el muro de sol.
  for (const [i, c] of cuartos.entries()) {
    await respiro()
    const alto = 0.62, ped = new T.Mesh(i % 2 ? (() => { const g = new T.CylinderGeometry(0.86, 0.86, alto, 72); const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, u.getX(i) * 1.0, p.getY(i) * 0.16 + p.getZ(i) * (Math.abs(g.attributes.normal.getY(i)) > 0.5 ? 0.16 : 0)); return g })() : caja(1.5, alto, 1.5), c.canto)
    ped.position.set(0, alto / 2, zB); ped.castShadow = ped.receiveShadow = true; c.g.add(ped)
    c.frasco = new T.Group(); c.frasco.position.set(0, alto, zB); c.g.add(c.frasco); c.tipos = {}; c.giro = { a: -0.16, v: 0, meta: -0.16 }
    const cv = PL.lienzoNuevo(); cv.width = 2048; cv.height = 1300; const x = cv.getContext('2d'), FU = t => { x.font = `900 ${t}px "Sansita Swashed"` }, ren = c.l.rotulo || [c.l.nombre]
    FU(100); const tam = Math.min(760, 100 * 1900 / Math.max(...ren.map(t => x.measureText(t).width))); FU(tam)
    const asc = x.measureText(ren[0]).actualBoundingBoxAscent, baja = x.measureText(ren.at(-1)).actualBoundingBoxDescent, paso = tam * 0.84
    x.fillStyle = '#fff'; ren.forEach((t, k) => x.fillText(t, 60, 30 + asc + k * paso)); c.pintaRotulo = () => c.rotulo.material.color.set(noche ? (c.l.pintura ? oscuro.pinturas[c.l.id] : '#e9dfd2') : (c.l.pintura || '#fff'))
    const usado = Math.min(1300, asc + baja + (ren.length - 1) * paso + 60), tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 16; tx.repeat.set(1, usado / 1300); tx.offset.set(0, 1 - usado / 1300)
    const an = 5.6, al = an * usado / 2048, rot = new T.Mesh(new T.PlaneGeometry(an, al), new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.9, bumpMap: relieve, bumpScale: 0.9, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 0.6 }))
    rot.receiveShadow = true; c.rotulo = rot; c.pintaRotulo()
    c.acomoda = v => { const e = (v ? 0.5 : 0.9) * (c.l.rotulo ? 0.86 : 1), d = (v ? 0.9 : 0.55) + an * e / 2, n = MED, h = v ? Math.min(H[i] - al * e / 2 - 0.3, 4.42) : Math.min(H[i] - al * e / 2 - 0.3, 5.45 - al * e / 2); rot.scale.setScalar(e); rot.position.set(-Math.sin(n) * d + Math.cos(n) * (GRUESO / 2 + 0.006), h, Math.cos(n) * d + Math.sin(n) * (GRUESO / 2 + 0.006)) }
    rot.rotation.y = P / 2 - MED; c.g.add(rot)
  }

  const pintar = (c, forzar) => {
    if (!forzar && Math.abs(c.color.r - c.meta.r) + Math.abs(c.color.g - c.meta.g) + Math.abs(c.color.b - c.meta.b) < 0.002) return
    c.color.lerp(c.meta, forzar ? 1 : 0.09); const h = {}; c.color.getHSL(h)
    for (const q of c.pinta) q.m.color.setHSL((h.h + q.dh + 1) % 1, Math.min(1, h.s + q.ds), Math.max(0.02, h.l + q.dl))
    c.reb.color.copy(c.color).lerp(BLANCO, noche ? 0 : 0.72)
  }
  // Graderío: tres escalones detrás del pedestal. Ahí espera toda la línea; el elegido sale al pedestal.
  const ALTO = 0.62, CHICO = 0.4, TAN = Math.tan(MED), HUECO = 0.62, SEP = 0.78
  const FILAS = [{ z: 4.55, h: 0.3 }, { z: 3.75, h: 0.62 }, { z: 2.95, h: 0.94 }]
  const lugares = n => { const r = []; for (const f of FILAS) { const w = TAN * f.z - GRUESO / 2 - 0.35, m = Math.max(1, Math.floor((w - HUECO - SEP / 2) / SEP) + 1); for (let k = 0; k < m; k++) for (const lado of [-1, 1]) r.push({ x: lado * (HUECO + SEP / 2 + k * SEP), y: f.h, z: f.z }) } return r.slice(0, n).map((s, n) => ({ ...s, n })) }
  const vistazo = (it, grande) => { it.grande = grande; it.f.userData.etiqueta.map = etiqueta(it.p, it.f.userData.aspecto, logo, grande ? 1 : (0.42)); it.f.userData.etiqueta.needsUpdate = true }
  for (const c of cuartos) {
    await respiro()
    FILAS.forEach(f => { const w = TAN * f.z - GRUESO / 2 + 0.06, o = new T.Mesh(caja(w * 2, f.h, 0.8), c.canto); o.position.set(0, f.h / 2, f.z); o.castShadow = o.receiveShadow = true; c.g.add(o) })
    const ps = productos.filter(p => p.linea === c.l.id), sitios = lugares(ps.length - 1); let k = 0
    c.gr = new T.Group(); c.g.add(c.gr)
    c.items = []; for (const p of ps) { await respiro(); const f = frasco(p.tipo, mats); c.gr.add(f); c.items.push({ p, f, t: 0, meta: 0, sobre: 0, sitio: null, desde: null }) }
    const ini = c.items.find(it => it.p.slug === c.l.inicial) || c.items[0]
    c.items.forEach(it => { if (it === ini) { it.t = it.meta = 1; it.desde = { x: 0, y: ALTO, z: zB, n: 0 } } else it.sitio = sitios[k++] })
    for (const it of c.items) { await respiro(); vistazo(it, it === ini) }
    c.principal = ini; c.reloj = 0; c.ve = false; c.hover = null
    c.meta.copy(muroDe(ini.p, c)); pintar(c, true)
  }
  await respiro()
  const camL = new T.Vector3(), q1 = new T.Vector3(), q2 = new T.Vector3()
  const rebota = x => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2)
  const mover = (c, t, dt) => {
    const k = quieto ? 1 : 1 - Math.exp(-dt * 3.4), kh = quieto ? 1 : 1 - Math.exp(-dt * 12); camL.copy(cam.position); c.g.worldToLocal(camL)
    const g = c.giro, prop = g.a + (quieto || g.arrastra ? 0 : Math.sin(t * 0.0005) * 0.07)
    for (const it of c.items) {
      if (it.t !== it.meta) { it.t += (it.meta - it.t) * k; if (Math.abs(it.meta - it.t) < 0.002) { it.t = it.meta; if (!it.t && it.grande) vistazo(it, false) } sucio = true }
      const h = c.hover === it ? 1 : 0; if (Math.abs(h - it.sobre) > 0.002) { it.sobre += (h - it.sobre) * kh; sucio = true } else it.sobre = h
      const S = it.sitio || it.desde, e = suave(it.t), ap = it.meta ? 1 : Math.min(1, Math.max(0, (c.reloj - 0.35 - S.n * 0.09) / 0.6))
      const x = mezcla(S.x, 0, e), z = mezcla(S.z, zB, e), y = mezcla(S.y, ALTO, e) + Math.sin(P * e) * 1.7 - (1 - ap) * 0.7 + it.sobre * 0.22
      const esc = mezcla(CHICO, 1, e) * (it.meta ? 1 : Math.max(0, rebota(ap))) * (1 + it.sobre * 0.12)
      it.f.visible = esc > 0.01; it.f.position.set(x, y, z); it.f.scale.setScalar(Math.max(esc, 0.0001))
      const mira = Math.atan2(camL.x - x, camL.z - z) - 0.16 + (quieto ? 0 : Math.sin(t * 0.0008 + S.n * 1.7) * 0.07)
      it.f.rotation.y = mezcla(mira, prop, e)
    }
  }
  // Centro (de -1 a 1) y radio en píxeles de un producto del graderío.
  const zona = it => { const h = (it.f.userData.alto || 3) * it.f.scale.x; it.f.getWorldPosition(q1); q2.copy(q1); q1.y += h * 0.5; q2.y += h; q1.project(cam); q2.project(cam); return [q1.x, q1.y, Math.max(24, Math.abs(q2.y - q1.y) * A / 2 * 1.15)] }
  const cerca = (i, x, y) => {
    const c = cuartos[i]; let mejor = null, md = 1e9
    for (const it of c.items) {
      if (it === c.principal || !it.f.visible || it.t > 0.05) continue
      const [zx, zy, r] = zona(it), d = Math.hypot((zx - x) * W / 2, (zy - y) * A / 2); if (d < r && d < md) { md = d; mejor = it }
    }
    return mejor
  }

  // Salida
  const PUNTOS = movil ? 10 : 22
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: movil ? 0 : 4 }); rt.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType)
  const rtAo = new T.WebGLRenderTarget(4, 4)
  const chico = { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }, rtB = new T.WebGLRenderTarget(4, 4, chico), rtV = new T.WebGLRenderTarget(4, 4, chico)
  const u = { img: { value: rt.texture }, prof: { value: rt.depthTexture }, ao: { value: rtAo.texture }, bloque: { value: rtB.texture }, tope: { value: rtV.texture }, alcance: { value: 2 }, px: { value: new T.Vector2() }, cerca: { value: cam.near }, lejos: { value: cam.far }, tanf: { value: 1 }, asp: { value: 1 }, foco: { value: 9 }, apert: { value: 1 }, t: { value: 0 }, velo: { value: 0 }, sol: { value: new T.Vector3() } }
  const mAo = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: OCLUSION, uniforms: u, depthTest: false, depthWrite: false })
  const mFin = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FINAL, uniforms: u, defines: { MUESTRAS: PUNTOS }, depthTest: false, depthWrite: false })
  const mBloque = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: BLOQUE, uniforms: u, depthTest: false, depthWrite: false })
  const mVecinos = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: VECINOS, uniforms: u, depthTest: false, depthWrite: false })
  const pase = new T.Mesh(new T.PlaneGeometry(2, 2), mFin); pase.frustumCulled = false; const eP = new T.Scene(); eP.add(pase); const cP = new T.Camera()

  let W = 1, A = 1, vertical = false, escala = 1, reposo = false, quietud = 0, fijo = 0
  const medir = () => {
    W = lienzo.clientWidth; A = lienzo.clientHeight; const dpr = Math.min(devicePixelRatio || 1, movil ? 2 : 1.5); const q = dpr * (fijo || (reposo ? Math.min(1, escala * (movil ? 1.45 : 1.7)) : escala)); renderer.setDrawingBufferSize(W, A, q)
    const w = Math.round(W * q), h = Math.round(A * q); rt.setSize(w, h); rtAo.setSize(w >> 1, h >> 1); rtB.setSize(Math.ceil(w / 16), Math.ceil(h / 16)); rtV.setSize(Math.ceil(w / 16), Math.ceil(h / 16)); u.alcance.value = Math.ceil(0.022 * h / 16 + 0.1); u.px.value.set(1 / w, 1 / h); u.asp.value = W / A; cam.aspect = W / A; vertical = W / A < 0.95 || (W <= 820 && W / A < 1.3); cuartos.forEach(c => c.acomoda(vertical)); cam.updateProjectionMatrix(); sucio = true
  }

  // Tomas: 0 = vista aérea, 1..N = cuartos.
  const ojo = new T.Vector3(), mira = new T.Vector3(), puntero = { x: 0, y: 0, sx: 0, sy: 0 }
  let s = 0, sMeta = 0, ficha = 0, fichaMeta = 0, sucio = true, entrada = quieto ? 1 : 0
  const toma = q => {
    if (q <= 0) return vertical ? { az: -0.36, r: 52, y: 43, mr: 0, my: A < 620 ? -13.5 : -12, fov: 34, sol: 0.75, se: 0.92, dx: 0 } : { az: 0.1, r: 36.6, y: 34.4, mr: 0, my: 0.1, fov: 33, sol: 0.8, se: 0.86, dx: 12.4 + Math.max(0, W / A - 1.6) * 2.6 }
    const i = Math.min(N, q) - 1, az = MED + i * GIRO
    const base = vertical ? { az: az + 0.06, r: 20.5, y: 3.6, mr: 4.4, my: 0.2, fov: 39, sol: 0.62, se: 0.86, dx: 0 } : { az: az + 0.02, r: 17.8, y: 3.1, mr: 4.9, my: 2.3, fov: 32, sol: 0.62, se: 0.82, dx: 2.35 }
    return q > N ? { ...base, az: az + 0.7, r: 24, y: 15, mr: 0, my: 0 } : base
  }
  const aire = t => Math.sin(Math.PI * t)
  function colocar(t) {
    const i = Math.floor(s), f = s - i, e = suave(Math.min(1, Math.max(0, (f - 0.18) / 0.64))), a = toma(i), b = toma(i + 1), m = k => mezcla(a[k], b[k], e)
    const cruza = i >= 1 && i < N ? aire(e) : 0
    let az = m('az') + puntero.sx * 0.05, r = m('r') + cruza * 4.2, y = m('y') + cruza * 1.9 + puntero.sy * 0.35, mr = m('mr') - cruza * 2, my = m('my') + cruza * 0.2, fov = m('fov'), dx = m('dx')
    if (ficha > 0.001) { const k = suave(ficha); r = mezcla(r, vertical ? 20.8 : 12.7, k); y = mezcla(y, 2.5, k); my = mezcla(my, vertical ? -0.1 : 1.95, k); mr = mezcla(mr, zB, k); dx = mezcla(dx, vertical ? 0 : 1.15, k) }
    if (entrada < 1) { const k = 1 - Math.pow(1 - entrada, 3); az -= (1 - k) * 0.9; r += (1 - k) * 12; y += (1 - k) * 10 }
    ojo.set(Math.sin(az) * r, y, Math.cos(az) * r); mira.set(Math.sin(az) * mr, my, Math.cos(az) * mr)
    if (!vertical && cam.aspect < 1.5) fov = 360 / P * Math.atan(Math.tan(fov * P / 360) * 1.5 / cam.aspect)
    cam.position.copy(ojo); cam.fov = fov; cam.lookAt(mira)
    // encuadre: el motivo se corre a un lado para dejar sitio al texto
    const d = ojo.distanceTo(mira), an = 2 * d * Math.tan(fov * P / 360) * cam.aspect; cam.setViewOffset(W, A, dx / an * W, 0, W, A); cam.updateProjectionMatrix(); u.tanf.value = Math.tan(fov * P / 360)
    const sa = az + m('sol') + 0.12 * Math.sin(t * 0.00012), se = m('se'); sol.position.set(Math.sin(sa) * Math.cos(se) * 28, Math.sin(se) * 28, Math.cos(sa) * Math.cos(se) * 28)
    const cerca = Math.min(1, s / 0.8); u.foco.value = mezcla(d, r - zB, cerca); u.apert.value = mezcla(0.12, 1.15, suave(Math.max(0, cerca))) * (1 - 0.6 * cruza)
    fondo.set(cieloDe(i === 0 ? -1 : Math.max(0, Math.min(N - 1, i - 1)))).lerp(new T.Color(cieloDe(Math.max(0, Math.min(N - 1, i === 0 ? 0 : i)))), e); escena.background.copy(fondo)
  }

  let previo = 0, activo = true, id = 0, cuadros = 0, lento = 0.016, muestras = 0; const medida = {}
  function dibujar(t) {
    u.t.value = t * 0.001 % 10; if (!quieto) viento.value = t * 0.001 % 3600
    renderer.setRenderTarget(rt); renderer.render(escena, cam); medida.calls = renderer.info.render.calls; medida.tri = renderer.info.render.triangles
    pase.material = mAo; renderer.setRenderTarget(rtAo); renderer.render(eP, cP)
    pase.material = mBloque; renderer.setRenderTarget(rtB); renderer.render(eP, cP); pase.material = mVecinos; renderer.setRenderTarget(rtV); renderer.render(eP, cP)
    pase.material = mFin; renderer.setRenderTarget(null); renderer.render(eP, cP)
  }
  const nada = new T.PerspectiveCamera(1, 1, 0.01, 0.02), rtN = new T.WebGLRenderTarget(1, 1); nada.position.set(0, 5000, 0); nada.lookAt(0, 6000, 1); nada.updateMatrixWorld()
  function sombras() {
    if (!activo) return
    renderer.shadowMap.needsUpdate = true; escena.matrixWorldAutoUpdate = false; renderer.setRenderTarget(rtN); renderer.render(escena, nada); renderer.setRenderTarget(null); escena.matrixWorldAutoUpdate = true
  }
  function paso(t) {
    const dt = Math.min(0.05, (t - previo) / 1000 || 0.016); previo = t
    if (entrada < 1) entrada = Math.min(1, entrada + dt / 2.6)
    const k = quieto ? 1 : 1 - Math.exp(-dt * 5.5); s += (sMeta - s) * k; ficha += (fichaMeta - ficha) * (quieto ? 1 : 1 - Math.exp(-dt * 5)); puntero.sx += (puntero.x - puntero.sx) * 0.05; puntero.sy += (puntero.y - puntero.sy) * 0.05
    colocar(quieto ? 0 : t)
    cuartos.forEach((c, i) => {
      pintar(c); const cerca = Math.abs(s - 1 - i) < 1.4 || s < 1
      if (cerca && !quieto) for (const p of c.plantas) { p.o.rotation.z = (Math.sin(t * 0.0011 + p.f) * 0.042 + Math.sin(t * 0.00031 + p.f * 2.3) * 0.03) * p.v; p.o.rotation.x = Math.cos(t * 0.0008 + p.f * 1.3) * 0.026 * p.v }
      const g = c.giro; if (g.arrastra) g.a = g.meta; else { g.v += ((g.meta - g.a) * 60 - g.v * 12) * dt; g.a += g.v * dt }
      const d = Math.abs(s - 1 - i), ve = s < 1.05 || d < 0.85
      if (ve && !c.ve) { c.ve = true; c.reloj = quieto ? 99 : 0 } else if (!ve && s > 1.05 && d > 1.6) c.ve = false
      c.reloj += dt; if (c.reloj < 2.6) sucio = true; mover(c, t, dt)
    })
    cuartos.forEach((c, i) => { const ver = s < 1.02 || Math.abs(s - 1 - i) < 1.6; c.gr.visible = ver; for (const p of c.plantas) p.o.visible = ver })
    cuadros++; renderer.shadowMap.needsUpdate = movil ? ((sucio || Math.abs(sMeta - s) > 0.004) && cuadros % 3 === 0) || cuadros % 6 === 0 : sucio || Math.abs(sMeta - s) > 0.004 || cuadros % 4 === 0; if (!movil || cuadros % 3 === 0) sucio = false
    const aparte = movil && !fijo && renderer.shadowMap.needsUpdate && cuadros > 1; if (aparte) renderer.shadowMap.needsUpdate = false
    dibujar(t); if (aparte) setTimeout(sombras)
    if (!quieto && !fijo && entrada >= 1 && quietud < 14) { lento += (dt - lento) * 0.06; if (++muestras > 24 && lento > (movil ? 1 / 34 : 1 / 56) && escala > 0.62) { escala = Math.max(0.6, escala * 0.85); muestras = 0; medir() } }
  }
  // En movimiento manda la fluidez; en reposo, la nitidez (la mitad de cuadros, más resolución).
  let par = 0, movido = 0, cedidos = 0; const vallas = []; const gl = renderer.getContext()
  const ciclo = t => {
    if (!activo) return
    id = requestAnimationFrame(ciclo)
    if (cedidos > 0) { cedidos--; return }
    while (vallas.length && gl.getSyncParameter(vallas[0], gl.SYNC_STATUS) === gl.SIGNALED) gl.deleteSync(vallas.shift())
    if (vallas.length > 1) { if (t - previo < 400) return; vallas.splice(0).forEach(v => gl.deleteSync(v)) }
    const mueve = Math.abs(sMeta - s) > 0.002 || Math.abs(fichaMeta - ficha) > 0.004 || entrada < 1 || cuartos.some(c => c.giro.arrastra || Math.abs(c.giro.v) > 0.02 || c.reloj < 2.6 || c.items.some(it => it.t !== it.meta || it.sobre !== (c.hover === it ? 1 : 0)))
    quietud = mueve ? 0 : quietud + 1; if (mueve) movido = t; const calma = t - movido > 700
    if (reposo !== calma && escala < 1) { reposo = calma; medir() }
    if (quietud > 14 && ++par % 2) return
    paso(t); vallas.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush()
  }
  {
    escena.updateMatrixWorld(true); const fijos = new Set(cuartos.flatMap(c => [c.muro, c.canto, c.piso])), grupos = new Map()
    escena.traverse(o => { if (o.isMesh && fijos.has(o.material)) { if (!grupos.has(o.material)) grupos.set(o.material, []); grupos.get(o.material).push(o) } })
    for (const [m, os] of grupos) {
      if (os.length < 2) continue
      const geo = mergeGeometries(os.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld)), false); if (!geo) continue
      os.forEach(o => { o.parent.remove(o); o.geometry.dispose() })
      const u = new T.Mesh(geo, m); u.castShadow = u.receiveShadow = true; escena.add(u)
    }
  }
  marca('medir'); await gpuLibre(renderer); medir(); addEventListener('resize', medir)
  colocar(0)
  // compila sin congelar la página y arranca cuando todo está listo
  // pronto: ya se puede dibujar. Antes, activar() y tema() solo guardan el estado (dibujar compilaría de golpe).
  let muerto = false, pronto = false
  await respiro()
  const sombraDe = new Map(), LADO = { [T.FrontSide]: T.BackSide, [T.BackSide]: T.FrontSide, [T.DoubleSide]: T.DoubleSide }
  const gS = new T.Group(), texturas = new Set(), mallas = []
  escena.traverse(o => { if (o.isMesh) mallas.push(o) })
  for (const o of mallas) {
    const m = o.material; if (Array.isArray(m)) continue
    for (const k of ['map', 'roughnessMap', 'bumpMap', 'normalMap', 'alphaMap']) if (m[k]) texturas.add(m[k])
    if (!o.castShadow) continue
    const clave = m.clippingPlanes?.length ? m : 'todo'
    if (!sombraDe.has(clave)) {
      const d = new T.MeshDepthMaterial(); d.side = m.shadowSide ?? LADO[m.side]; d.map = m.map; d.alphaMap = m.alphaMap; d.alphaTest = m.alphaTest
      d.clipShadows = m.clipShadows; d.clippingPlanes = m.clippingPlanes; d.clipIntersection = m.clipIntersection
      sombraDe.set(clave, d); gS.add(new T.Mesh(o.geometry, d))
    }
    o.customDepthMaterial = sombraDe.get(clave)
  }
  const compila = (que, camara, meta, destino = rt) => { renderer.setRenderTarget(destino); const p = renderer.compileAsync(que, camara, meta); renderer.setRenderTarget(null); return p }
  const listo = (async () => {
    // De un material a la vez: mandar todos juntos llena la cola de la tarjeta de video y detiene la página.
    marca('compila'); const espera = [], enVuelo = [], vistos = new Set()
    // Seis a la vez: con todos en fila, los programas de la propia página esperaban detrás medio segundo.
    const turno = async () => { enVuelo.push(espera.at(-1)); if (enVuelo.length > 5) await enVuelo.shift(); await gpuLibre(renderer) }
    for (const o of mallas) {
      const k = [].concat(o.material).map(m => m.uuid) + '|' + o.receiveShadow + '|' + Object.keys(o.geometry.attributes)
      if (vistos.has(k)) continue
      vistos.add(k); const suelta = new T.Mesh(o.geometry, o.material); suelta.receiveShadow = o.receiveShadow
      const n = renderer.info.programs.length; espera.push(compila(suelta, cam, escena))
      await (renderer.info.programs.length > n ? turno() : respiro())
     ; if (muerto) return
    }
    for (const o of gS.children) { espera.push(compila(o, sol.shadow.camera, escena)); await turno(); if (muerto) return }
    for (const [m, d] of [[mAo, rtAo], [mBloque, rtB], [mVecinos, rtV], [mFin, null]]) { pase.material = m; espera.push(compila(eP, cP, null, d)) }
    await Promise.all(espera); marca('texturas')
    for (const t of texturas) { renderer.initTexture(t); await gpuLibre(renderer); if (muerto) return } // una por una: juntas ocupaban la tarjeta 0.7 s y la página esperaba
    marca('uniformes'); await alista(renderer); if (muerto) return
    marca('pase')
    // Un pase con todo visible sube geometrías y sombras; el siguiente cuadro ya es el normal.
    await respiro(); if (muerto) return
    const ocultos = []; escena.traverse(o => { if (!o.visible) { ocultos.push(o); o.visible = true } })
    renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(rt); renderer.render(escena, cam); renderer.setRenderTarget(null)
    ocultos.forEach(o => { o.visible = false }); renderer.shadowMap.needsUpdate = true
    marca('espera'); await gpuLibre(renderer); if (muerto) return
    marca('listo'); pronto = true; if (activo) id = requestAnimationFrame(ciclo)
  })()

  return {
    listo, ir: v => { sMeta = v }, cede: () => { if (movil) cedidos = 1 },
    // Tema: de noche los muros toman su color contrario, el sol se vuelve luna y una lámpara alumbra los productos.
    tema(o) { if (o === noche) return; noche = o; ponLuz(); cuartos.forEach(c => { c.meta.copy(muroDe(c.principal.p, c)); pintar(c, true); c.pintaRotulo() }); sucio = true; if (activo && pronto) { colocar(0); renderer.shadowMap.needsUpdate = true; dibujar(performance.now()) } }, saltar: v => { s = sMeta = v; entrada = 1 }, puntero: (x, y) => { puntero.x = x; puntero.y = y }, ficha: v => { fichaMeta = v ? 1 : 0 },
    producto(i, p) {
      const c = cuartos[i], nuevo = c.items.find(it => it.p.slug === p.slug), viejo = c.principal; if (!nuevo || nuevo === viejo) return
      const g = c.giro; g.a = g.meta = -0.16; g.v = 0; if (c.hover === nuevo) c.hover = null
      viejo.sitio = nuevo.sitio; viejo.meta = 0; nuevo.desde = nuevo.sitio; nuevo.sitio = null; nuevo.meta = 1; c.principal = nuevo; vistazo(nuevo, true)
      c.meta.copy(muroDe(p, c)); sucio = true
    },
    // ¿el punto cae sobre un producto del graderío? marca: lo levanta como señal
    elegir(i, x, y, marca) { const it = i >= 0 && i < N ? cerca(i, x, y) : null; if (marca) cuartos.forEach(c => { c.hover = it && c.items.includes(it) ? it : null }); return it ? it.p.slug : null },
    agarrar(i) { const g = cuartos[i].giro; g.arrastra = true; g.meta = g.a }, girar(i, d) { cuartos[i].giro.meta += d }, soltar(i) { const g = cuartos[i].giro; g.arrastra = false; g.v = 0; g.meta = Math.round((g.a + 0.16) / (P * 2)) * P * 2 - 0.16 },
    activar(v) { if (v && !activo) { activo = true; previo = 0; if (pronto) id = requestAnimationFrame(ciclo) } else if (!v) { activo = false; cancelAnimationFrame(id) } },
    cuarto: (x, y) => { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x, y), cam); const pl = new T.Plane(new T.Vector3(0, 1, 0), 0), q = new T.Vector3(); if (!r.ray.intersectPlane(pl, q) || q.length() > RAD + 2) return -1; let a = Math.atan2(q.x, q.z); if (a < 0) a += P * 2; return Math.floor(a / GIRO) % N },
    resalta(slug) { for (const c of cuartos) c.hover = c.items.find(it => slug && it.p.slug === slug) ?? null },
    // Lo que la página necesita para saber qué se tocó: la cámara y las zonas del cuarto que se ve.
    zonas() {
      const i = Math.round(s) - 1, c = cuartos[i], de = v => Math.round(v * 1000) / 1000, rayo = new T.Matrix4().multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse).elements.map(v => Math.round(v * 1e5) / 1e5)
      if (!c) return { i, rayo, items: [], toca: null }
      const q = new T.Vector3(); c.frasco.getWorldPosition(q); q.y += 1.4; const k = 1 / (cam.position.distanceTo(q) * Math.tan(cam.fov * P / 360)); q.project(cam)
      return { i, rayo, items: c.items.filter(it => it !== c.principal && it.f.visible && it.t <= 0.05).map(it => { const [x, y, r] = zona(it); return [it.p.slug, de(x), de(y), Math.round(r)] }), toca: [de(q.x), de(q.y), de(0.85 * k / cam.aspect), de(1.7 * k)] }
    },
    // ¿el punto cae sobre el producto?
    toca: (i, x, y) => { const q = new T.Vector3(); cuartos[i].frasco.getWorldPosition(q); q.y += 1.4; const d = cam.position.distanceTo(q); q.project(cam); const u = 1 / (d * Math.tan(cam.fov * P / 360)); return Math.abs(q.y - y) < 1.7 * u && Math.abs(q.x - x) < 0.85 * u / cam.aspect },
    destruir() { muerto = true; activo = false; cancelAnimationFrame(id); removeEventListener('resize', medir); renderer.dispose(); renderer.forceContextLoss() }, fijar: v => { fijo = v; medir() }, cuadro: t => paso(t), info: () => ({ escala, ...medida, programas: renderer.info.programs?.length }), estado: () => ({ s, sMeta, ficha, entrada }),
  }
}
