/**
 * Carga productos de ../datos/productos.csv y sus fotos uniformadas de S2.
 * Uso: npm run cargar            (crea los que faltan)
 *      npm run cargar -- --actualizar   (también reescribe textos y precios; nunca el stock)
 */
import config from '@payload-config'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { getPayload } from 'payload'

const RAIZ = resolve(process.cwd(), '..')
const FOTOS = resolve(RAIZ, 'legado/frontend/public/img/productos')
const PC = 'POR CONFIRMAR'

function leerCSV(texto: string): Record<string, string>[] {
  const filas: string[][] = []
  let campo = '', fila: string[] = [], comillas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++ }
      else if (c === '"') comillas = false
      else campo += c
    } else if (c === '"') comillas = true
    else if (c === ',') { fila.push(campo); campo = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++
      fila.push(campo); filas.push(fila); fila = []; campo = ''
    } else campo += c
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila) }
  const [enc, ...resto] = filas.filter((f) => f.some(Boolean))
  return resto.map((f) => Object.fromEntries(enc.map((k, i) => [k.replace(/^﻿/, ''), f[i] ?? ''])))
}

const texto = (v?: string) => (!v || v.trim() === PC ? '' : v.trim())

const payload = await getPayload({ config })
const actualizar = process.argv.includes('--actualizar')
const filas = leerCSV(readFileSync(resolve(RAIZ, 'datos/productos.csv'), 'utf8')).filter(
  (r) => r.se_vende?.trim().toLowerCase() === 'si' && r.precio_mxn?.trim(),
)
let creados = 0, actualizados = 0
for (const [i, r] of filas.entries()) {
  const datos = {
    slug: r.slug.trim(),
    nombre: r.nombre.trim(),
    linea: r.linea.trim(),
    precio: Number(r.precio_mxn),
    descripcion: texto(r.descripcion_propuesta),
    presentacion: texto(r.presentacion),
    ingredientes: texto(r.ingredientes),
    modoUso: texto(r.modo_de_uso),
    objetivo: texto(r.objetivo_bienestar),
    posicion: i,
  }
  const previo = await payload.find({ collection: 'productos', where: { slug: { equals: datos.slug } }, limit: 1, overrideAccess: true })
  if (previo.docs[0] && !actualizar) continue
  let foto: number | undefined
  const archivo = resolve(FOTOS, `${datos.slug}-1080.webp`)
  if (!previo.docs[0]?.foto && existsSync(archivo)) {
    const m = await payload.create({ collection: 'medios', data: { alt: datos.nombre }, filePath: archivo, overrideAccess: true })
    foto = m.id as number
  }
  if (previo.docs[0]) {
    await payload.update({ collection: 'productos', id: previo.docs[0].id, data: { ...datos, ...(foto ? { foto } : {}) } as never, overrideAccess: true })
    actualizados++
  } else {
    await payload.create({ collection: 'productos', data: { ...datos, stock: Number(r.stock || 0), foto } as never, overrideAccess: true })
    creados++
  }
}
console.log(`Productos creados: ${creados}. Actualizados: ${actualizados}. Filas válidas: ${filas.length}.`)
process.exit(0)
