# Impresión de sol, paso 1: la base (en curso)

Encargo: `Ideas\ENCARGO_SUMAR_IMPRESION_DE_SOL.md`, solo el paso 1. Rama local `impresion-de-sol`, sin subir.

## Hecho
- **Letra:** comparadas cuatro parejas en `letras.html`. Escogida: Shippori Mincho 800 (44 kB) con Sofia Sans (40 kB). Las dos ya estaban en la computadora; licencia OFL por confirmar en su archivo.
- **Plantas:** `hojas_tex.py` hace la nervadura y roturas; `placas.py` las monta en Blender con sol y cielo (`bash placas.sh aroma cbd ...`). Son las del patio publicado: agave en Microdosis, plátano y helecho en Tinturas, buganvilia en Cuidado, cáñamo en CBD, lavanda en Aromaterapia. Romero solo para Aromazen Romero.
- **Brocha:** `sol.py`, doce manos distintas (`python sol.py` hace `brochas.png`). `Hoja` trae `mancha`, `frasco` (huella del mismo tamaño y sombra) y `quieta` (zona cargada bajo el texto). `mancha` y `frasco` aún no se han probado en una lámina.

## Falta
- `p.html` con Portada, Producto y Panel de hoy, a 1440x900 y a 390 (pintar a doble tamaño).
- Portada en celular: los cinco patios antes de 764 px, con frascos de unos 165 px, y el botón abajo.
- Panel: el largo y el tono de la brochada dicen las horas de espera; las horas van escritas en el papel. Sin plantas.
- Medir contraste sobre el pigmento real: captura con el texto oculto y comparar en cada renglón. Meta 4.5 a 1.
- Dos correcciones, hoja `capturas\mano_sol_1.png`, aviso a Arthemis en ocho renglones y parar.

No tocar: patio 3D (André no ha decidido), hojas `mano_dic30_*`, textos de salud.
