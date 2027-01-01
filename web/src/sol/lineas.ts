/** Composición de cada línea: su cabecera (las mismas medidas de muestras/sol2/lineas.py) y el lugar de cada impresión en el muro. */
import type { Lugar } from './Escena'

export interface Cabeza { id: string; hoja: string; titulo: [string, string?]; n: [Lugar, Lugar]; p: [Lugar, Lugar]; clara?: 'papel' | 'noche' }
export const CABEZAS: Cabeza[] = [
  { id: 'todos', hoja: 'li-todos', titulo: ['Productos'], n: [[44, 150, 230], [12, 84, 80]], p: [[60, 392, 22, 520], [18, 184, 18, 260]] },
  { id: 'microdosis', hoja: 'li-mic', titulo: ['Microdosis'], n: [[44, 104, 262], [13, 76, 73]], p: [[60, 372, 22, 560], [18, 308, 18, 250]], clara: 'papel' },
  { id: 'tinturas', hoja: 'li-tin', titulo: ['Tinturas'], n: [[40, 410, 300], [12, 264, 92]], p: [[64, 700, 22, 600], [18, 366, 18, 300]] },
  { id: 'cbd', hoja: 'li-cbd', titulo: ['CBD'], n: [[30, 190, 560], [12, 130, 168]], p: [[1010, 716, 22, 360], [124, 424, 18, 236]], clara: 'noche' },
  { id: 'aromaterapia', hoja: 'li-aro', titulo: ['Aromaterapia'], n: [[44, 130, 204], [13, 82, 55]], p: [[60, 350, 22, 420], [18, 150, 18, 250]], clara: 'papel' },
  { id: 'cuidado', hoja: 'li-cui', titulo: ['Cuidado', 'personal'], n: [[560, 130, 212], [112, 92, 64]], p: [[576, 560, 22, 420], [116, 236, 18, 236]] },
]

/** Columna donde empieza, cuántas ocupa, cuánto baja o sube y tamaño del nombre. Computadora: 72 columnas de 20; celular: 39 de 10. */
type Sitio = [col: number, span: number, baja: number, z: number]
export const MURO: Record<string, [Sitio, Sitio]> = {
  // Microdosis: abre Relax; Propóleo y Revitasex salen de la hoja
  'microdosis-relax': [[4, 28, 0, 72], [1, 39, 0, 50]],
  'microdosis-hipertension': [[35, 20, -40, 54], [3, 20, 0, 31]],
  'microdosis-diabetes': [[58, 13, 90, 46], [25, 13, 90, 29]],
  'propoleo-natural': [[1, 31, 60, 60], [1, 39, 0, 42]],
  'microdosis-gastritis': [[36, 17, 0, 52], [3, 15, 60, 31]],
  'microdosis-colitis': [[57, 14, -130, 50], [20, 20, 0, 34]],
  'vias-respiratorias': [[4, 17, 0, 46], [3, 20, 0, 31]],
  'depuracion-de-higado': [[24, 12, 90, 42], [25, 13, 110, 27]],
  'calculos-biliares': [[39, 15, -110, 48], [3, 16, 0, 31]],
  'varices-circulacion': [[56, 17, 20, 46], [21, 19, 90, 31]],
  'microdosis-artritis': [[4, 15, 70, 52], [3, 15, 70, 31]],
  'ciclo-menstrual': [[22, 12, -60, 44], [21, 17, 0, 31]],
  revitasex: [[37, 36, 0, 76], [1, 39, 0, 52]],
  // Tinturas: una escalera que baja
  'revitalizador-13-1': [[3, 18, 0, 48], [1, 28, 0, 36]],
  'antioxidante-13-1': [[22, 15, 150, 46], [15, 23, 0, 34]],
  'desparasitante-herba-clean-13-1': [[38, 19, 300, 40], [1, 33, 0, 32]],
  'inhibidor-herba-clean-13-1': [[58, 14, 470, 38], [17, 21, 0, 30]],
  // CBD: dos hojas, la fuerte al doble
  'cannabidiol-full-spectrum-100mg': [[4, 22, 110, 50], [3, 24, 0, 32]],
  'cannabidiol-full-spectrum-1000mg': [[35, 34, -170, 64], [1, 39, 0, 42]],
  // Aromaterapia: cuelgan a distinta altura
  'aromazen-canela-cbd': [[4, 15, 110, 46], [3, 17, 0, 27]],
  'aromazen-lavanda-cbd': [[22, 19, -40, 54], [21, 19, -50, 27]],
  'aromazen-menta-cbd': [[44, 14, 90, 44], [3, 17, 0, 27]],
  'aromazen-romero-cbd': [[60, 12, 0, 42], [24, 14, 30, 27]],
  // Cuidado personal: el ungüento manda
  'unguento-analgesico-cbd': [[3, 27, 0, 56], [1, 34, 0, 38]],
  'desodorante-de-coco-stick-40g': [[34, 15, -70, 42], [3, 15, 0, 27]],
  'desodorante-de-coco-roll-on-60g': [[53, 20, 40, 46], [20, 20, 70, 29]],
  'crema-corporal-humectante-250g': [[16, 26, 0, 54], [6, 34, 0, 38]],
  'lubrisex-natural': [[48, 14, -60, 48], [3, 17, 0, 32]],
}
/** Orden de lectura dentro de su línea. Lo que no está aquí va después y toma su lugar de NUEVOS. */
export const ORDEN = new Map(Object.keys(MURO).map((s, i) => [s, i]))
/** Un producto nuevo entra con una de estas medidas, según su turno: nunca dos seguidas iguales. */
const NUEVOS: [Sitio, Sitio][] = [
  [[4, 20, 0, 50], [3, 22, 0, 32]], [[27, 15, 80, 44], [26, 12, 70, 26]], [[45, 24, -40, 54], [1, 39, 0, 40]],
  [[6, 14, 40, 44], [3, 15, 50, 29]], [[24, 26, 0, 54], [20, 20, 0, 32]], [[54, 15, 90, 46], [9, 28, 0, 36]],
]
export const sitio = (slug: string, turno: number) => MURO[slug] ?? NUEVOS[turno % NUEVOS.length]
