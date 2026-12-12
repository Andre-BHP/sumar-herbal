// Única fuente de colores, líneas y envases. Nombre, precio, descripción y uso salen de productos.csv al construir.
const pal = (muro, fondo, texto, boton, canto, btinta) => ({ muro, fondo, texto, boton, canto, btinta })
export const PALETAS = {
  rojo: pal('#bd1420', '#8a0d17', '#fff1e6', '#ffc933', '#c98700', '#3b0a10'),
  agua: pal('#0e848c', '#07545b', '#effbf7', '#ff9468', '#c9532a', '#3a1008'),
  rosa: pal('#d8316f', '#93174a', '#fff0f4', '#cfe84f', '#86a312', '#26300a'),
  sol: pal('#f2b90a', '#ffd65c', '#3f2100', '#7a35a0', '#4b1a68', '#ffffff'),
  lila: pal('#9c60ae', '#5a2870', '#fdf0ff', '#74e3d5', '#2c9f93', '#0d3330'),
  naranja: pal('#c04206', '#8f3104', '#fff1e4', '#ffd24a', '#cf9000', '#3b1603'),
  miel: pal('#cf7a08', '#874802', '#fff4e0', '#ffe08a', '#cf9a2a', '#3b2000'),
  hoja: pal('#3f8f2b', '#245c17', '#f3ffe9', '#ffbe4d', '#cc8010', '#33200a'),
  morado: pal('#7d4a9c', '#4b2563', '#fbf1ff', '#ffd24a', '#cf9000', '#33160a'),
  oliva: pal('#74760a', '#4c4e05', '#fdfde6', '#ffd24a', '#c98f00', '#33230a'),
  menta: pal('#237a45', '#165431', '#eefff3', '#ffacc6', '#d3607f', '#3f0a1c'),
  canela: pal('#9a3f25', '#6d2813', '#fff0e8', '#ffcfa3', '#cf8a55', '#3b1608'),
}
export const LINEAS = [
  { id: 'microdosis', nombre: 'Microdosis', paleta: 'rojo', cielo: '#f3b9b4', inicial: 'microdosis-relax', lema: 'Fórmulas herbales en gotero de 30 ml, para tomar en pequeñas dosis.' },
  { id: 'tinturas', nombre: 'Tinturas', paleta: 'agua', cielo: '#b9dfe6', inicial: 'antioxidante-13-1', lema: 'Tinturas herbales en gotero de 30 ml.' },
  { id: 'cuidado', nombre: 'Cuidado personal', corto: 'Cuidado', rotulo: ['Cuidado', 'personal'], paleta: 'rosa', cielo: '#c5e3f0', inicial: 'desodorante-de-coco-stick-40g', lema: 'Desodorantes de coco, crema, ungüento y lubricante.' },
  { id: 'cbd', nombre: 'CBD', paleta: 'sol', pintura: '#4d2a00', cielo: '#bcd8f2', inicial: 'cannabidiol-full-spectrum-100mg', lema: 'Aceite de CBD de espectro completo, en dos concentraciones.' },
  { id: 'aromaterapia', nombre: 'Aromaterapia', paleta: 'lila', cielo: '#f5c6d6', inicial: 'aromazen-lavanda-cbd', lema: 'Roll-on de aromaterapia con CBD, en cuatro aromas.' },
].map(l => ({ ...l, muro: PALETAS[l.paleta].muro }))

const micro = (slug, corto, titulo, neto = '30 ml') => ({ slug, corto, neto, linea: 'microdosis', tipo: 'microdosis', etiqueta: { modelo: 'micro', color: '#d5121d', titulo } })
const tint = (slug, corto, titulo, paleta, color, tinta, pie, sobre = 'HERBAL', claro = true) => ({ slug, corto, neto: '30 ml', linea: 'tinturas', tipo: 'gotero', paleta, etiqueta: { modelo: 'tintura', color, titulo, tinta, pie, sobre, claro } })
const aroma = (slug, corto, color, paleta) => ({ slug, corto, neto: '5 ml', linea: 'aromaterapia', tipo: 'rollon', paleta, etiqueta: { modelo: 'aroma', color, titulo: corto.toUpperCase() } })
const cuida = (slug, corto, tipo, modelo, neto) => ({ slug, corto, neto, linea: 'cuidado', tipo, etiqueta: { modelo } })
const cbd = (slug, corto, tipo) => ({ slug, corto, linea: 'cbd', tipo, etiqueta: { modelo: 'cbd', color: '#f4dc12', titulo: corto.toUpperCase() } })
export const PRODUCTOS = [
  micro('microdosis-relax', 'Relax', 'RELAX'), micro('ciclo-menstrual', 'Ciclo Menstrual', 'CICLO MENSTRUAL'), micro('revitasex', 'Revitasex', 'REVITASEX'), micro('vias-respiratorias', 'Vías Respiratorias', 'VÍAS RESPIRATORIAS'),
  micro('varices-circulacion', 'Varices / Circulación', 'VARICES/CIRCULACIÓN'), micro('depuracion-de-higado', 'Depuración de Hígado', 'DEPURACIÓN DE HÍGADO'), micro('calculos-biliares', 'Cálculos Biliares', 'CÁLCULOS BILIARES'),
  micro('microdosis-colitis', 'Colitis', 'COLITIS'), micro('microdosis-gastritis', 'Gastritis', 'GASTRITIS'), micro('microdosis-artritis', 'Artritis', 'ARTRITIS'), micro('microdosis-diabetes', 'Diabetes', 'DIABETES'), micro('microdosis-hipertension', 'Hipertensión', 'HIPERTENSIÓN'),
  { slug: 'propoleo-natural', corto: 'Propóleo', linea: 'microdosis', tipo: 'microdosis', paleta: 'miel', etiqueta: { modelo: 'propoleo' } },
  tint('antioxidante-13-1', 'Antioxidante', 'ANTIOXIDANTE', 'agua', '#6cc0c9', '#2f8f9a', '#e8861c'), tint('revitalizador-13-1', 'Revitalizador', 'REVITALIZADOR', 'naranja', '#f08a4e', '#c9541a', '#e8743a', 'HERBAL', false),
  tint('desparasitante-herba-clean-13-1', 'Desparasitante', 'DESPARASITANTE', 'hoja', '#86cc3c', '#4b8a1c', '#e8861c', 'HERBA-CLEAN', false), tint('inhibidor-herba-clean-13-1', 'Inhibidor', 'INHIBIDOR', 'morado', '#ab80c8', '#6b3f92', '#8c5cae', 'HERBA-CLEAN', false),
  cuida('desodorante-de-coco-stick-40g', 'Desodorante stick', 'stick', 'coco', '40 g'), cuida('desodorante-de-coco-roll-on-60g', 'Desodorante roll-on', 'carton', 'coco', '60 g'), cuida('crema-corporal-humectante-250g', 'Crema corporal', 'bomba', 'crema', '250 g'),
  cuida('unguento-analgesico-cbd', 'Ungüento', 'tarro', 'unguento'), cuida('lubrisex-natural', 'Lubrisex', 'tubo', 'lubrisex'),
  cbd('cannabidiol-full-spectrum-100mg', '100 mg', 'gotero'), cbd('cannabidiol-full-spectrum-1000mg', '1000 mg', 'negro'),
  aroma('aromazen-lavanda-cbd', 'Lavanda', '#b184b8', 'lila'), aroma('aromazen-romero-cbd', 'Romero', '#a89c20', 'oliva'), aroma('aromazen-menta-cbd', 'Menta', '#8aa83a', 'menta'), aroma('aromazen-canela-cbd', 'Canela', '#a9705f', 'canela'),
].map(p => { const paleta = p.paleta || LINEAS.find(l => l.id === p.linea).paleta; return { ...p, paleta, muro: PALETAS[paleta].muro } })
