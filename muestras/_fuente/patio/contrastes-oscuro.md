# Contrastes de los dos temas

El oscuro es el contrario del claro: en OKLCH la luz pasa a 1 - L (dentro de 0.17 a 0.96, para no llegar al negro puro) y el tono gira 180 grados. Solo se movió la luz del texto cuando una pareja no pasaba AA. Lo genera `oscuro.py`.

| Pareja | Claro | Oscuro | Colores del oscuro |
|---|---|---|---|
| Tinta sobre papel | 15.77 | 9.25 | `#8bc2b8` sobre `#0e141c` |
| Tinta 2 sobre papel | 7.90 | 5.29 | `#579489` sobre `#0e141c` |
| Tinta 2 sobre papel 2 | 6.99 | 4.94 | `#579489` sobre `#101c26` |
| Tinta sobre tarjeta | 16.73 | 9.52 | `#8bc2b8` sobre `#0f1012` |
| Texto del pie | 8.03 | 6.02 | `#000000` sobre `#b17c77` |
| Botón del pie | 8.93 | 6.01 | `#c09da2` sobre `#520a25` |
| rojo: texto sobre fondo | 8.82 | 5.61 | `#0c171e` sobre `#0b9eab` |
| rojo: botón | 11.04 | 7.70 | `#78c4c7` sobre `#0a1277` |
| agua: texto sobre fondo | 8.16 | 5.33 | `#181114` sobre `#b17c77` |
| agua: botón | 7.70 | 5.42 | `#7fc0ce` sobre `#034253` |
| rosa: texto sobre fondo | 7.73 | 5.12 | `#0c1815` sobre `#04998a` |
| rosa: botón | 10.14 | 6.68 | `#af9fc7` sobre `#30015d` |
| sol: texto sobre fondo | 10.52 | 7.03 | `#87afd0` sobre `#100f68` |
| sol: botón | 7.38 | 4.83 | `#0f0f0f` sobre `#598e05` |
| lila: texto sobre fondo | 9.68 | 6.15 | `#0e170d` sobre `#71a34f` |
| lila: botón | 8.93 | 6.01 | `#c09da2` sobre `#520a25` |
| naranja: texto sobre fondo | 7.26 | 4.94 | `#0c161f` sobre `#0491b0` |
| naranja: botón | 11.19 | 7.58 | `#84bad1` sobre `#100d6f` |
| miel: texto sobre fondo | 6.51 | 5.16 | `#000000` sobre `#2f85b7` |
| miel: botón | 11.69 | 7.53 | `#8db1d1` sobre `#0e1452` |
| hoja: texto sobre fondo | 7.75 | 5.20 | `#120a17` sobre `#a770b4` |
| hoja: botón | 9.41 | 6.43 | `#99b2ca` sobre `#002961` |
| morado: texto sobre fondo | 10.97 | 6.71 | `#10170d` sobre `#83a85d` |
| morado: botón | 11.56 | 7.84 | `#91bccc` sobre `#100d6f` |
| oliva: texto sobre fondo | 8.49 | 5.43 | `#110f1e` sobre `#8c82bc` |
| oliva: botón | 10.52 | 7.16 | `#9bafca` sobre `#100d6f` |
| menta: texto sobre fondo | 8.62 | 5.51 | `#190e16` sobre `#af7aa4` |
| menta: botón | 9.41 | 6.42 | `#71c3b9` sobre `#02372f` |
| canela: texto sobre fondo | 9.62 | 6.16 | `#0c171d` sobre `#34a3bd` |
| canela: botón | 11.28 | 7.36 | `#83bbcd` sobre `#012640` |

El vidrio del letrero se mide aparte, en píxeles, contra la escena 3D que tiene detrás (`ver.mjs` y la medición de vidrio).

## Vidrio del letrero sobre la escena 3D

Peor caso (percentil 2 de luz del vidrio capturado sin texto) contra el color del texto.

| Patio | Claro 1440 | Claro 390 | Oscuro 1440 | Oscuro 390 |
|---|---|---|---|---|
| Microdosis | 5.90 | 5.81 | 5.12 | 5.38 |
| Tinturas | 5.33 | 4.83 | 4.85 | 4.92 |
| Cuidado personal | 4.59 | 5.04 | 4.63 | 4.85 |
| CBD | 8.62 | 9.92 | 5.46 | 5.00 |
| Aromaterapia | 5.72 | 5.37 | 5.62 | 5.72 |
