# Impresión de sol, paso 1: la base (entregado, en revisión de Arthemis)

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
