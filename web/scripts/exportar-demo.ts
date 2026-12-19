/** Foto del catálogo para la demostración estática de Pages: npm run payload run scripts/exportar-demo.ts */
import fs from 'node:fs'
import { configEnvio, listarProductos } from '../src/servicios/catalogo'

const productos = await listarProductos()
const envio = await configEnvio()
fs.writeFileSync('src/demo/catalogo.json', JSON.stringify({ productos, envio }, null, 1) + '\n')
console.log(`demo: ${productos.length} productos`)
process.exit(0)
