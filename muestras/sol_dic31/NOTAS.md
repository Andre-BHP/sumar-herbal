# Impresión de sol

## Paso 2: la tienda (2026-12-31, en revisión de Arthemis)

Hoja: `capturas/mano_sol_2.png` (`node hoja2.mjs http://localhost:3105`, con la tienda local y pagos simulados).

- **Correcciones a la hoja 1:** el agave de Microdosis va de perfil, con pencas dentadas y dos puntas cortadas (`magueyes` en `placas.py`); en celular los cinco patios dicen «desde $X»; la ficha lleva tres hermanos.
- **Pigmento en la web:** `python web.py manchas plantas botones frascos`. Cada mancha es un WebP gris de doble alto: arriba, cuánto cubre; abajo, dónde se encima. El color lo pone el CSS (`--c`), así que la misma pieza sirve para las cinco líneas y para claro y oscuro.
- **Dónde está:** `web/src/sol/` (piel, portada, lámina, hermanos). El patio 3D quedó entero en `web/src/patio/`, sin ruta: `Inicio.tsx` es la portada anterior.
- **Hermanos:** en Microdosis y Tinturas se muestra uno de cada otra línea, no otras fórmulas de la misma, para que no suene a consejo de salud.
- **Medir contra la publicada:** `scripts/demo-pages.mjs` de cada versión, `scripts/medir/servir.mjs` en dos puertos y `scripts/medir/contra.mjs URL_A URL_B`; el LCP con `lcp.mjs`.
- **Aprendido:** una foto con prioridad alta en la ficha hace que el catálogo baje la foto grande de cada producto al preparar los enlaces (370 KB de más). Por eso `Lamina` va siempre con `loading="lazy"`.
- **Pruebas de recorrido:** correr la app con `APP_ENTORNO=pruebas`; si no, el límite de intentos frena la suite a la mitad.

Falta: panel completo, y la lámina del patio 3D como visita opcional (guardado hasta que André diga).

# Paso 1: la base (aprobado)

Encargo: `Ideas\ENCARGO_SUMAR_IMPRESION_DE_SOL.md`, solo el paso 1. Rama local `impresion-de-sol`, sin subir.

## Hecho
- **Letra:** comparadas cuatro parejas en `letras.html`. Escogida: Shippori Mincho 800 (44 kB) con Sofia Sans (40 kB). Las dos ya estaban en la computadora; licencia OFL leída en los metadatos de los dos archivos. A Shippori le faltan − « »: esos van en Sofia Sans.
- **Plantas:** `hojas_tex.py` hace la nervadura y roturas; `placas.py` las monta en Blender con sol y cielo (`bash placas.sh aroma cbd ...`). Son las del patio publicado: agave en Microdosis, plátano y helecho en Tinturas, buganvilia en Cuidado, cáñamo en CBD, lavanda en Aromaterapia. Romero solo para Aromazen Romero.
- **Brocha:** `sol.py`, doce manos distintas (`python sol.py` hace `brochas.png`). `Hoja` trae `mancha`, `frasco` (huella del mismo tamaño y sombra) y `quieta` (zona cargada bajo el texto). Ya probadas en las seis láminas.

- **Láminas:** `p.html` (interfaz), `laminas.py` (papel y pigmento), `saca.mjs` (fotos), `mide.py` (contraste), `hoja.mjs` (arma `capturas/mano_sol_1.png`). Todo junto: `bash hazlo.sh portada portada_m producto producto_m panel panel_m`. Antes hay que tener `placas/` (`bash placas.sh aroma cbd cuidado micro tint romero`, unos 12 min) y la carpeta `fondo/`.
- **Contraste del 3 % peor de cada renglón contra lo que tiene detrás:** Portada 4.7 y 5.3 en celular (el más bajo es CBD, tinta sobre amarillo); Producto 10.0 y 10.3; Panel 10.3 y 10.2. A 6 px alrededor de la tinta de los textos claros no hay papel ni frasco.

## Se ve y se dice
- Son imágenes fijas: nada responde al toque, no hay tema oscuro ni revelado y no se ha medido peso ni velocidad.
- Pedidos, nombres y montos del panel son de ejemplo.
- Un producto por línea en la portada; en celular solo Aromaterapia lleva precio.
- El centro del agave se vuelve casi blanco: ahí no se ve la nervadura.

## Sigue
Pasos 2 a 4 del encargo, solo cuando Arthemis revise la hoja.

No tocar: patio 3D (André no ha decidido), hojas `mano_dic30_*`, textos de salud.
