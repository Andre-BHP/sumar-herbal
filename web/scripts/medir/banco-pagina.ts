// @ts-nocheck: lo arma esbuild con una carpeta que se elige al medir.
// Página del banco de pruebas del 3D (la arma banco.mjs con esbuild). ESCENA es la carpeta de patio que se mide.
import { crearPatio } from 'ESCENA/escena.js'
import { armarPatio } from '@/patio/plantilla'
import { LINEAS, PRODUCTOS } from '@/patio/datos.js'
import { listarPrincipales } from '@/demo/catalogo'

const w = window as any
w.arma = async (movil: boolean, noche: boolean) => {
  const { datos } = armarPatio((await listarPrincipales()) as any)
  const productos = (PRODUCTOS as any[]).filter((p) => datos.productos[p.slug]).map((p) => ({ ...p, ...datos.productos[p.slug] }))
  const logo = new Image()
  logo.src = '/img/patio/logo.webp'
  await Promise.all([logo.decode(), document.fonts.load('900 100px "Sansita Swashed"', 'Sumar'), document.fonts.load('900 100px "Archivo Etiqueta"', 'Sumar'), document.fonts.load('500 20px "Archivo Etiqueta"', 'Sumar')])
  const lienzo = document.querySelector('canvas')!
  const t0 = performance.now()
  const patio: any = await crearPatio({ lienzo, lineas: (LINEAS as any).filter((l: any) => productos.some((p: any) => p.linea === l.id)), productos, logo, movil, quieto: false, oscuro: datos.oscuro, noche } as any)
  await patio.listo
  w.patio = patio
  patio.activar(false)
  patio.fijar(1)
  return Math.round(performance.now() - t0)
}
// Lleva la escena a una vista y la deja en el mismo instante siempre: así dos versiones se comparan pixel a pixel.
let reloj = 1e6
w.vista = async (s: number, ficha = false) => {
  reloj = Math.ceil(reloj / 1e5) * 1e5 + 1e5
  w.patio.saltar(s)
  w.patio.ficha(ficha)
  for (let i = 0; i < 160; i++) {
    w.patio.cuadro((reloj += 16.667))
    if (i % 5 === 4) { espera(); await new Promise((r) => setTimeout(r)) }
  }
}
w.foto = () => { w.patio.cuadro((reloj += 16.667)); return document.querySelector('canvas')!.toDataURL('image/png') }
const espera = () => { const gl = document.querySelector('canvas')!.getContext('webgl2')!; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)) }
// Milisegundos por cuadro con la cola de la tarjeta vacía al final. El menor de varias tandas: lo que cuesta sin estorbos.
w.costo = async (de: number, a: number, tandas = 6, n = 10) => {
  const r = [], js = []
  for (let k = 0; k < tandas; k++) {
    espera()
    await new Promise((r) => setTimeout(r, 30))
    const t = performance.now()
    for (let i = 0; i < n; i++) { w.patio.saltar(de + ((a - de) * i) / n); w.patio.cuadro((reloj += 16.667)) }
    js.push((performance.now() - t) / n)
    espera()
    r.push((performance.now() - t) / n)
  }
  return { ms: +Math.min(...r).toFixed(1), js: +Math.min(...js).toFixed(1), ...w.patio.info() }
}
