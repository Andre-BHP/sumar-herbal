/**
 * Arma el HTML de «El patio» (muestra D) con los productos reales de la base. Es la versión en
 * TypeScript de las funciones de muestras/_fuente/patio/construir.py: nombres, precios, textos y
 * existencias salen de Payload; colores, envases y orden, de datos.js.
 */
import type { ProductoVista } from '@/servicios/catalogo'
import { CUERPO } from './cuerpo'
import { LINEAS, PALETAS, PRODUCTOS } from './datos.js'
import OSC from './oscuro.json'
import TAM from './tamanos.json'
import { pesos } from '@/tienda/datos'
import { pub } from '@/tienda/ruta'

type Linea = (typeof LINEAS)[number] & { corto?: string; rotulo?: string[] }
type Pieza = (typeof PRODUCTOS)[number]

export interface DatoPatio {
  id: number
  nombre: string
  precio: number
  precioCentavos: number
  descripcion: string
  uso: string
  lineaNombre: string
  contenido: string
  ingredientes: string
  stock: number
  disponible: boolean
  ventaEnLinea: boolean
}

export interface DatosPatio {
  productos: Record<string, DatoPatio>
  fotos: Record<string, string>
  agregador: string
  oscuro: typeof OSC
}

/** Pantallas en las que el 3D usa el encuadre vertical (escena.js, medir): su imagen fija termina en -v. */
export const VERTICAL = '(max-aspect-ratio:19/20),(max-width:820px) and (max-aspect-ratio:13/10)'

const esc = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const foto = (s: string) => pub(`/img/patio/${s}.webp`)
const corto = (l: Linea) => l.corto ?? l.nombre
const ico = (n: string) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`
const PAL = PALETAS as Record<string, Record<string, string>>
const OPAL = OSC.paletas as Record<string, Record<string, string>>
const viste = (pal: string) =>
  Object.entries(PAL[pal])
    .map(([k, v]) => `--${k}:${v}`)
    .join(';') +
  ';' +
  Object.entries(OPAL[pal])
    .map(([k, v]) => `--o-${k}:${v}`)
    .join(';')

const AGREGA =
  `<span class="agregador" data-slug="@"><button class="boton" data-mas>${ico('bolsa')}Agregar</button><span class="contador" role="group" aria-label="Cantidad" hidden>` +
  `<button data-menos>${ico('menos')}</button><span>0</span><button data-mas>${ico('mas')}</button></span></span>`

export function armarPatio(lista: ProductoVista[]): { html: string; datos: DatosPatio } {
  const porSlug = new Map(lista.map((p) => [p.slug, p]))
  // Solo los productos que tienen envase 3D y retrato; los nuevos del panel aparecen en /catalogo.
  const prods = (PRODUCTOS as Pieza[]).filter((p) => porSlug.has(p.slug) && p.slug in TAM)
  const lineas = (LINEAS as Linea[])
    .filter((l) => prods.some((p) => p.linea === l.id))
    .map((l) => ({
      ...l,
      inicial: prods.some((p) => p.slug === l.inicial)
        ? l.inicial
        : prods.find((p) => p.linea === l.id)!.slug,
    }))
  const de = (l: Linea) => prods.filter((p) => p.linea === l.id)
  const productos: Record<string, DatoPatio> = {}
  for (const p of prods) {
    const v = porSlug.get(p.slug)!
    productos[p.slug] = {
      id: v.id,
      nombre: v.nombre.replace(/(\d)(mg|g)\b/g, '$1 $2'),
      precio: Math.round(v.precioCentavos / 100),
      precioCentavos: v.precioCentavos,
      descripcion: v.descripcion,
      uso: v.modoUso,
      lineaNombre: v.linea,
      contenido:
        v.presentacion ||
        ('neto' in p && p.neto ? `${p.neto}, según la etiqueta` : ''),
      ingredientes: v.ingredientes,
      stock: v.stock,
      disponible: v.disponible,
      ventaEnLinea: v.ventaEnLinea,
    }
  }
  const nombre = (s: string) => esc(productos[s].nombre)
  // Puertas de la portada: primera pantalla, se ven chicas. Versión de 240 px (scripts/patio.py).
  const mini = (s: string) => {
    const [w, h] = (TAM as Record<string, number[]>)[s]
    const k = Math.min(1, 240 / w, 290 / h)
    return `<img src="${pub(`/img/patio/${s}-mini.webp`)}" alt="" width="${Math.round(w * k)}" height="${Math.round(h * k)}" decoding="async">`
  }
  const img = (s: string, clase = '') => {
    const [w, h] = (TAM as Record<string, number[]>)[s]
    // En pantallas de 2x o más se pide la versión -hd (scripts/patio.py).
    return `<img${clase} src="${foto(s)}"${clase.includes('sombra') ? '' : ` srcset="${foto(s)} 1x, ${pub(`/img/patio/${s}-hd.webp`)} 2x"`} alt="" width="${w}" height="${h}" decoding="async" loading="lazy" fetchpriority="low">`
  }

  // El letrero sale ya escrito y con sus colores: cuando los ponía React, los cinco se acomodaban de golpe a medio
  // desplazamiento (0.3 a 0.4 s con CPU 4x). Lo que cambia después lo escribe Patio.tsx.
  const patio = (l: Linea) => {
    const s = l.inicial, p = productos[s], cual = `${de(l).findIndex((x) => x.slug === s) + 1} de ${de(l).length}`
    const n = de(l)
      .map(
        (p) =>
          `<button class="nicho" data-slug="${p.slug}" aria-pressed="${p.slug === s}" aria-label="${esc(p.corto)}" style="${viste(p.paleta)}"><span class="arco">${img(p.slug)}</span></button>`,
      )
      .join('')
    return (
      `<section class="paso" id="${l.id}" aria-label="Patio de ${l.nombre}" style="${viste(prods.find((x) => x.slug === s)!.paleta)}"><div class="fijo"><div class="rotulo"><div class="lamina"><div class="guia"><span data-lugar>${cual}</span><div><button class="redondo fav" data-fav="" aria-pressed="false" aria-label="Guardar ${nombre(s)}">${ico('corazon')}</button><button class="redondo" data-ir="-1" aria-label="Anterior">${ico('izq')}</button>` +
      `<button class="redondo" data-ir="1" aria-label="Siguiente">${ico('der')}</button></div></div><h2>${nombre(s)}</h2><p class="texto">${esc(p.descripcion)}</p><div class="compra"><span class="precio">${pesos(p.precio * 100)}</span>${AGREGA.replace('@', s)}<button class="boton suave" aria-label="Ver de cerca" data-ficha>${ico('giro')}<span>Ver de cerca</span></button></div>` +
      `<div class="nichos" role="group" aria-label="Productos de ${l.nombre}">${n}</div></div></div></div></section>`
    )
  }
  const pieza = (p: Pieza) => {
    const s = p.slug
    return (
      `<article class="pieza" data-slug="${s}" data-linea="${p.linea}" style="${viste(p.paleta)}"><button class="vitrina" aria-label="Ver de cerca ${nombre(s)}">${img(s, ' class=sombra')}${img(s)}<span class="ver">${ico('giro')}</span></button>` +
      `<button class="fav" data-fav="${s}" aria-pressed="false" aria-label="Guardar ${nombre(s)}">${ico('corazon')}</button><div class="abajo"><h4>${nombre(s)}</h4><div class="fila"><span class="precio">$${productos[s].precio.toLocaleString('es-MX')}</span>${AGREGA.replace('@', s)}</div></div></article>`
    )
  }
  const estante = (l: Linea) =>
    `<section class="estante" data-linea="${l.id}" aria-labelledby="e-${l.id}" style="${viste(l.paleta)}"><div class="cab-linea">` +
    `<div class="etiqueta"><h3 id="e-${l.id}">${l.nombre}</h3><p>${esc(l.lema)}</p><a class="boton" href="#${l.id}">Entrar al patio</a></div><span class="frascos">${de(
      l,
    )
      .slice(0, 3)
      .map((p) => `<img data-de="${p.slug}" alt="">`)
      .join('')}</span></div>${de(l).map(pieza).join('')}</section>`
  const puertas = lineas
    .map(
      (l) =>
        `<a class="puerta" href="#${l.id}" style="${viste(l.paleta)}"><span class="arco">${mini(l.inicial)}</span><span>${corto(l)}</span></a>`,
    )
    .join('')

  const piezas: Record<string, string> = {
    // Respaldo sin 3D (y mientras carga): de día y de noche; solo la primera de cada tema se pide de entrada.
    FOTOS: (['dia', 'noche'] as const)
      .flatMap((m) =>
        [0, 1, 2, 3, 4, 5].map((i) => {
          const f = `${pub('/img/patio/')}quieta-${m === 'noche' ? 'noche-' : ''}${i}`
          // Se piden cuando hacen falta (Patio.tsx y el script de abajo).
          return `<img class="${m}${i === 0 ? ' ve' : ''}" data-i="${i}" data-src="${f}.webp" data-srcset="${f}-800.webp 800w, ${f}.webp 1600w" sizes="100vw" alt="" width="1600" height="1000" decoding="async" fetchpriority="low">`
        }),
      )
      .join('') +
      // Al leer la página: pide solo la primera imagen del tema que se ve (la otra no se baja).
      `<script>(function(){var o=document.documentElement.classList.contains('oscuro')?'noche':'dia',i=document.querySelector('.escena img.'+o+'[data-i="0"]');if(i){i.fetchPriority='high';if(matchMedia('${VERTICAL}').matches)i.src=i.dataset.src.replace('.webp','-v.webp');else{i.srcset=i.dataset.srcset;i.src=i.dataset.src}delete i.dataset.src}})()</script>`,
    PUERTAS: puertas,
    PATIOS: lineas.map(patio).join('\n  '),
    // El catálogo (unos 800 nodos) va en un <template>: no entra al DOM ni se calcula su estilo hasta que la
    // persona se acerca a él, lo busca o lo filtra (Patio.tsx, armarPiezas). El texto sigue en el HTML.
    PIEZAS: `<template data-piezas>${lineas.map(estante).join('')}</template>`,
    AGREGADOR: AGREGA.replace('data-slug="@"', 'data-slug=""'),
    FILTROS:
      `<button class="ficha-pieza" data-f="" aria-pressed="true" style="--fondo:var(--tinta);--texto:var(--papel)">Todos <b>${prods.length}</b></button>` +
      lineas
        .map(
          (l) =>
            `<button class="ficha-pieza" data-f="${l.id}" aria-pressed="false" style="${viste(l.paleta)}">${l.nombre} <b>${de(l).length}</b></button>`,
        )
        .join(''),
  }
  // Solo se ve en celular (patio-extra.css): cambia entre las imágenes quietas y el 3D.
  let html = CUERPO.replace('<div class="titular">', `<div class="titular"><button type="button" class="modo" data-modo>${ico('giro')}<span>Ver en 3D</span></button>`)
  for (const [k, v] of Object.entries(piezas)) html = html.split(`@@${k}@@`).join(v)
  html = html.split('data-slug="@"').join('data-slug=""')
  const fotos = Object.fromEntries(prods.map((p) => [p.slug, foto(p.slug)]))
  return { html, datos: { productos, fotos, agregador: AGREGA, oscuro: OSC } }
}
