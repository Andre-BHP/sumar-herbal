# Impresión de sol, segunda vuelta (muestras)

Encargo: `Ideas\ENCARGO_SUMAR_IMPRESION_DE_SOL_2.md`. Todo vive en `muestras/sol2`; la tienda (`55ea816`) no se toca.

- `especimenes.py` (Blender) y `corte.py`: 29 plantas sueltas en `esp/`, vistas a contraluz. `blender -b --factory-startup -P especimenes.py -- magu flor ...`
- `imp.py`: el motor. `Lam` = papel + pigmentos + lo que tapó la luz (`tapa`) + contrapruebas (`contra`) + gotas + lo apoyado encima (`frasco`, `prensada`, `retazo`).
- `recetas.py`: las trece Microdosis en datos (`recetas.json`) y `auto(slug, linea)` para productos nuevos.
- `formas.py`: `capturas/mano_sol2_formas.png`. `foto.mjs pagina.html salida.png ancho [escala] [alto]`.

Ocho formas: lámina, contraprueba, tira, charco, gota, lavado, retazo, doble sol. La mano de brocha seca, una vez por pantalla.
Ronda 1: se corrigió brocha pixelada, semillas rotas, contraprueba con grano de piedra y charcos con forma de papa. Ronda 2: textos encima de las formas, hijuelo parecido a la hoja de CBD, retícula pareja.

**Regla de las impresiones: ninguna recuerda un órgano, un hueso, sangre ni el padecimiento del nombre, ni parece cannabis si el producto no lleva CBD.**
Ronda 4 (corrección de Arthemis): Depuración, agave de aguja visto de arriba (era hijuelo). Vías respiratorias, tejido de ixtle (era quiote, parecía costillas). Artritis, agave de aguja en la esquina del brochazo (era raíz, parecía mano). Ciclo menstrual, roseta rosa completa (era mancha roja). Con la misma regla: Diabetes, semillas casi negras sin charco; Varices, campo de magueyes; Revitasex, maguey claro bajo el medio sol; Propóleo, hilos amarillos. El maguey se rehízo con 19 pencas: con pocas y la de en medio más larga parecía cannabis. `quio` e `hiju` ya no se usan en Microdosis.
Color (`Ideas\COLORES_POR_PROYECTO.md`): las mezclas ya no van de morado a azul, de amarillo a verde ni de rojo a cobre. El azul de PayPal es del marcador del proveedor.

## Páginas
- `pag.py`: el texto es HTML; mide dónde cae cada renglón, calma ahí la huella, pinta y mide el contraste real del 5 % peor. Parte la lámina en tramos: el primero llega con la página y los demás al bajar.
- `pa.py`, portada A, «Una sola hoja»: negativo denso de orilla a orilla.
- `pb.py`, portada B, «Contraprueba»: papel limpio, las plantas son el color y un tallo baja por toda la página cambiando de línea.
- En la línea, frascos grandes y desiguales; el nombre va afuera, de 46 a 72 px en computadora y de 30 a 50 px en celular.
- `pc.py`: Línea, Producto, Bolsa (vacía, 1, 4 y 8), Datos y Pago. `cuch.py` hace las cucharas.
- Ronda 3: textos tapados por plantas, hojas del pedido encima del menú, «Gíralo» sobre el vidrio, etiqueta cortada; Datos y Pago se parecían (el pedido de Datos pasó a la orilla); Artritis y Revitasex repetían el brochazo (Revitasex ahora es medio sol).

## Frasco que se gira (`giro/`)
- `giro.js` (1.3 KB) llega con la página; `visor.js` (123 KB) solo al tocar. Parte de `web/src/patio/frascos.js`, sin modificarlo. `arma.mjs` lo empaqueta en `giro/listo/` (no se guarda), `poster.py` saca la imagen, `prueba.mjs` lo prueba y `video.mjs` lo graba.
- Gira hasta 65 grados a cada lado: no hay foto trasera. La etiqueta del 3D está redibujada a partir de las fotos; no es la foto.
- Medido en celular simulado (CPU 4x, 1.6 Mb/s): baja 234 KB y tarda de 3.4 a 4.3 s en aparecer la primera vez; mientras, la imagen se inclina con el dedo. En computadora, de 0.4 a 3 s. Al girar en celular, de 51 a 60 cuadros por segundo según la corrida.
- Se cierra con Escape o «Cerrar» y no queda ningún lienzo. Con ahorro de datos o sin WebGL: imagen con acercamiento, sin bajar el 3D (probado con `?sin3d`).

## Peso en celular simulado (CPU 4x, 1.6 Mb/s, 150 ms)
| Página | Al abrir | Recorrida | Lo principal (mediana) | Corridas |
|---|---|---|---|---|
| Portada A | 186 KB | 317 KB | 1.25 s (0.94 a 2.38) | 6 |
| Portada B | 267 KB | 384 KB | 1.14 s (1.01 a 1.92) | 14 |
| Línea | 228 KB | 328 KB | 1.20 s | 1 |
| Producto | 173 KB | 241 KB | 1.30 s (1.10 a 1.80) | 6 |
| Bolsa | 74 KB | 74 KB | 1.04 s | 1 |
| Pago | 72 KB | 72 KB | 1.01 s | 1 |

La computadora tenía otros trabajos corriendo; algunas corridas de las portadas y del producto pasan de 1.5 s.
Son muestras, sin el código de la tienda: el peso real se mide al pasarlas. Sin saltos y de 46 a 60 cuadros por segundo al bajar (casi todas de 56 a 60).

## Sin comprobar
- Anchos distintos de 390 y 1440, letra al 200 %, tema oscuro, toque real, pellizco en un teléfono y los cinco segundos con otras personas.
- Envío, Gracias y Rastreo no están hechos: van en el punto 5.

## Fotos traseras que faltan (los 28)
Hipertensión, Diabetes, Relax, Colitis, Gastritis, Artritis, Cálculos Biliares, Varices / Circulación, Vías Respiratorias, Depuración de Hígado, Ciclo Menstrual, Revitasex, Propóleo Natural; Revitalizador, Antioxidante, Desparasitante Herba-Clean e Inhibidor Herba-Clean 13+1; Cannabidiol 100 mg y 1000 mg; Aromazen Canela, Lavanda, Menta y Romero; Ungüento Analgésico CBD, Desodorante de Coco en stick y roll-on, Crema Corporal Humectante, Lubrisex Natural. También faltan las medidas de cada frasco.

## Para que André decida (no está hecho)
Armar cajas, guardar la impresión, suscripciones y surtir frasco por frasco.
