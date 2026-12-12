import { crearPatio } from './escena.js'
import { LINEAS, PRODUCTOS } from './datos.js'
const logo = new Image(); logo.src = 'logo.png'
Promise.all([logo.decode(), document.fonts.load('900 100px Archivo', 'SUMAR'), document.fonts.load('500 20px Archivo')]).then(() => {
  window.patio = crearPatio({ lienzo: document.querySelector('canvas'), lineas: LINEAS, productos: PRODUCTOS, logo, movil: innerWidth < 700, quieto: false }); window.listo = true
})
