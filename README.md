# Sumar Herbal

Tienda en línea de productos naturistas de Sumar Herbal (Zapopan, Jalisco).

| Carpeta | Qué contiene |
|---|---|
| `backend/` | API en FastAPI con arquitectura hexagonal |
| `frontend/` | Sitio en Angular |
| `datos/` | Inventario de productos (`productos.csv`) y su generador |
| `fotos/` | Fotos originales de producto y sus versiones procesadas |
| `docs/adr/` | Decisiones de arquitectura |

Avance y pendientes: [`PROGRESO.md`](PROGRESO.md).

## Muestras de diseño

`muestras/` tiene las propuestas de diseño en HTML estático. La elegida es la D, «El patio» (`muestras/d.html`): cinco patios en 3D, uno por línea, con tema claro y oscuro. Se publica en GitHub Pages en modo demostración: no hay pago ni servidor, y el botón de pago solo muestra un aviso.

- Fuente: `muestras/_fuente/patio/` (`python construir.py` arma `muestras/d.html`; `node probar.mjs` corre las pruebas de recorrido).
- Contrastes de los dos temas: `muestras/_fuente/patio/contrastes-oscuro.md`.
- Capturas y videos: `muestras/capturas/`.

## Herramientas y créditos

- **three.js** (MIT, Copyright © 2010-2026 three.js authors): escena 3D de la muestra D, empaquetada dentro de `d.html`.
- **Tipografías** con licencia SIL Open Font License 1.1, autoalojadas: Young Serif, Archivo, Sansita y Sansita Swashed, Alegreya y Alegreya Sans, Atkinson Hyperlegible Next, Figtree y Gabarito.
- **iroFactory**, por RemiH06 (MIT): https://github.com/RemiH06/iroFactory. La luz entre hojas del catálogo y del pie toma la idea de `iro-012` (`shared/components/bookworm/greenhouse.js`). El dibujo y el código son propios; no se copió código.
- **React Bits**, por David Haz (MIT + Commons Clause): https://reactbits.dev. Las curvas de nivel del catálogo toman la idea de *Topography* y el semitono de los frascos, la de *Halftone Reveal*. Se escribieron desde cero en `muestras/_fuente/patio/fondos.js`. No se copió ni se redistribuye código de React Bits, porque su cláusula Commons Clause no permite redistribuir sus componentes ni versiones portadas.
- **Memoires**: el cambio de tema con mancha de tinta se adaptó como una gota de extracto (`muestras/_fuente/patio/tema.js`).
- **Fotos de producto**: propiedad de Sumar Herbal. Las etiquetas 3D se redibujaron a partir de ellas, sin frases de salud.
- Herramientas de desarrollo: esbuild, Playwright, axe-core, Pillow y ffmpeg.
