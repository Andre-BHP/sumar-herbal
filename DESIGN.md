# Sumar Herbal: sistema de diseño

Dirección: **jardín botánico en lavanda**. Luminoso, editorial y botánico. Frascos recortados sobre fondos lila pálidos, láminas de plantas en trazo morado fino y una serif editorial con carácter. Debe sentirse como una marca de bienestar cuidada, no como farmacia ni como plantilla.

Los tokens viven en `frontend/src/styles/tokens.css`. Este archivo explica por qué existen.

## 1. Color

El morado es la voz de la marca. Turquesa, verde y lima son colores de **categoría e ilustración**, nunca de botones (dis-006, dis-043).

| Token | Valor | Uso | Contraste medido |
|---|---|---|---|
| `--lav` | `#7B5FC0` | Botón primario, contador del carrito, estado activo. Un solo botón sólido por vista (dis-051) | Blanco sobre `--lav`: 4.95 (AA) |
| `--lav-dark` | `#5A40A0` | Hover del primario, enlaces y la palabra en cursiva del titular | Sobre `--cream`: 7.40 (AAA) |
| `--lav-light` | `#EDE8FB` | Fondo de secciones alternas, chips | `--dark` encima: 14.93 |
| `--lav-pale` | `#F0EBFF` | Fondo de tarjeta de producto (línea sin color propio) | |
| `--cream` | `#FAF7FF` | Fondo base de la página | `--dark` encima: 16.87 |
| `--dark` | `#1A1428` | Texto principal, pie | |
| `--muted` | `#5C5470` | Texto secundario (derivado de `--dark`) | Sobre `--cream`: 6.70 |
| `--teal` | `#2BBCBE` | Solo líneas Aromaterapia y CBD: punto de categoría, fondo pálido de tarjeta, trazos de ilustración | Como texto sobre claro falla (2.19); nunca se usa como texto |
| `--green` | `#8CC63F` | Solo línea Microdosis y el indicador "En existencia" | Igual: solo relleno con texto `--dark` (8.74) |
| `--lime` | `#D4E04A` | Solo ilustración y la flor del logo | |

Fondos de categoría (tinte muy pálido para la tarjeta del frasco):

| Línea | Color | Fondo pálido |
|---|---|---|
| Microdosis | `--green` | `#F1F7E6` |
| Tinturas | `--lav` | `#F0EBFF` |
| CBD | `--teal` | `#E6F7F7` |
| Aromaterapia | `--teal` | `#E6F7F7` |
| Cuidado personal | `--lav-light` | `#F4F0FC` |

Error: `#B42335` (6.0 sobre `--cream`). Éxito: texto `--dark` con punto `--green`.

## 2. Tipografía

Dos familias y una mono (dis-066, dis-090). Todas autoalojadas con `@fontsource` (sin peticiones a Google; mejor privacidad y LCP).

| Rol | Fuente | Notas |
|---|---|---|
| Display | **Fraunces** variable (opsz, SOFT, WONK) | Solo títulos. Una palabra por título en cursiva y en `--lav-dark` (dis-022): "Suma *salud* a tu vida". |
| Texto | **Inter Tight** variable | Párrafos, interfaz, botones |
| Mono | **Geist Mono** | Precios, gramajes, folios de pedido |

Escala (rem, base 16 px, razón 1.25 con fluidez en títulos):

| Token | Tamaño |
|---|---|
| `--t-xs` | 0.8125 |
| `--t-sm` | 0.9375 |
| `--t-base` | 1.0625 |
| `--t-lg` | 1.25 |
| `--t-xl` | clamp(1.5, 1.2 + 1vw, 1.875) |
| `--t-2xl` | clamp(2, 1.4 + 2.4vw, 3) |
| `--t-3xl` | clamp(2.6, 1.6 + 4.4vw, 5.25) |

Reglas: interlineado 1.55 en texto y 1.02 en display; medida máxima de párrafo 62ch; `text-wrap: balance` en títulos y `pretty` en párrafos; números tabulares en precios.

## 3. Espacio, radios y sombras

- Espaciado en múltiplos de 4 px: `--s-1` 4 … `--s-12` 96, más `--s-section` clamp(64px, 10vw, 144px) entre secciones.
- Contenedor: 1240 px máximo con canal lateral de 16 px en móvil y 32 px desde 768 px.
- Radios: `--r-sm` 8 px (chips, campos), `--r-md` 16 px (tarjetas), `--r-lg` 28 px (bento y cajón), `--r-pill` para botones.
- Sombras suaves y tintadas de morado, nunca grises: `--sombra-1` para tarjetas en reposo, `--sombra-2` al pasar el cursor y en el cajón.

## 4. Material (dis-009)

Papel lila pálido mate con grano muy sutil (SVG de ruido al 4 % en el fondo base). Sin vidrio ni degradados brillantes. Las láminas botánicas son trazo de un solo color (`--lav` al 35 %) sobre el papel.

## 5. Producto (dis-008, dis-002)

Todas las fotos pasan por `fotos/procesar_fotos.py`: fondo transparente, lienzo 4:5, producto al 80 % de la altura con la base al 90 %, misma sombra de contacto tintada de morado. Se sirven en AVIF y WebP a 360, 720 y 1080 px. La tarjeta pone el frasco sobre el fondo pálido de su línea.

## 6. Movimiento (dis-023, dis-036, dis-058)

- Duraciones: `--d-rapida` 160 ms (hover, foco), `--d-media` 280 ms (cajón, vista rápida), `--d-lenta` 520 ms (momentos firma).
- Curvas: `--ease-salida` cubic-bezier(0.22, 1, 0.36, 1) para entradas; `--ease-entrada` cubic-bezier(0.64, 0, 0.78, 0) para salidas.
- Un momento firma por página (sección 1 del plan; los tres completos son S8). En lanzamiento: entrada escalonada del héroe, View Transition entre catálogo y producto, frasco que vuela a la bolsa (FLIP, menos de 600 ms, dis-071).
- `prefers-reduced-motion: reduce` apaga traslaciones y deja solo cambios de opacidad.

## 7. Componentes

| Componente | Regla |
|---|---|
| Botón primario | Relleno `--lav`, texto blanco, píldora, 48 px de alto. Uno por vista |
| Botón secundario | Contorno 1.5 px `--dark` al 20 %, texto `--dark` |
| Enlace | `--lav-dark`, subrayado de 1 px con `text-underline-offset: 0.2em` |
| Chip de categoría | Punto de 8 px del color de la línea + texto `--dark` |
| Campo | 48 px de alto, borde `--dark` al 18 %, foco con anillo `--lav` de 3 px |
| Tarjeta de producto | Fondo pálido de línea, foto 4:5, nombre en Inter Tight 600, precio en mono, botón "Agregar" secundario (el primario de la vista es el carrito) |
| Cajón del carrito | Cerrado por defecto, desde la derecha, `--r-lg` a la izquierda, atrapa el foco, Esc cierra |

## 8. Accesibilidad y calidad

axe sin violaciones; sin scroll horizontal a 360 px; Lighthouse 95 o más; LCP menor a 2.5 s; foco visible siempre; objetivos táctiles de 44 px o más; textos alternativos de producto con nombre y presentación.

## 9. Voz

Español de México, cercano y claro. Sin promesas de curar. Cada producto y el pie llevan la leyenda: "Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa." Sin emojis.
