# Impresión de sol, segunda vuelta (muestras)

Encargo: `Ideas\ENCARGO_SUMAR_IMPRESION_DE_SOL_2.md`. Todo vive en `muestras/sol2`; la tienda (`55ea816`) no se toca.

- `especimenes.py` (Blender) y `corte.py`: 28 plantas sueltas en `esp/`, vistas a contraluz. `blender -b --factory-startup -P especimenes.py -- magu flor ...`
- `imp.py`: el motor. `Lam` = papel + pigmentos + lo que tapó la luz (`tapa`) + contrapruebas (`contra`) + gotas + lo apoyado encima (`frasco`, `prensada`, `retazo`).
- `recetas.py`: las trece Microdosis en datos (`recetas.json`) y `auto(slug, linea)` para productos nuevos.
- `formas.py`: `capturas/mano_sol2_formas.png`. `foto.mjs pagina.html salida.png ancho [escala] [alto]`.

Ocho formas: lámina, contraprueba, tira, charco, gota, lavado, retazo, doble sol. La mano de brocha seca, una vez por pantalla.
Ronda 1: se corrigió brocha pixelada, semillas rotas, contraprueba con grano de piedra y charcos con forma de papa. Ronda 2: textos encima de las formas, hijuelo parecido a la hoja de CBD, retícula pareja.

**Regla de las impresiones: ninguna recuerda un órgano, un hueso, sangre ni el padecimiento del nombre, ni parece cannabis si el producto no lleva CBD.**
Ronda 4 (corrección de Arthemis): Depuración, agave de aguja visto de arriba (era hijuelo). Vías respiratorias, tejido de ixtle (era quiote, parecía costillas). Artritis, agave de aguja en la esquina del brochazo (era raíz, parecía mano). Ciclo menstrual, roseta rosa completa (era mancha roja). Con la misma regla: Diabetes, semillas casi negras sin charco; Varices, campo de magueyes; Revitasex, maguey claro bajo el medio sol; Propóleo, hilos amarillos. El maguey se rehízo con 19 pencas: con pocas y la de en medio más larga parecía cannabis. `quio` e `hiju` ya no se usan en Microdosis.
Color (`Ideas\COLORES_POR_PROYECTO.md`): las mezclas ya no van de morado a azul, de amarillo a verde ni de rojo a cobre. El azul de PayPal es del marcador del proveedor.

Ronda 5 (revisión de Arthemis): fuera las cucharas y su frase; «30 ml» es ahora el frasco y la sombra que dejó, con la toma de la etiqueta. Portada B: nombre escrito en las trece, la pluma pasa por detrás del título y la lavanda lo cruza solo con el tallo. Portada A: Tinturas llena su hueco. Bolsa y Pago: frascos enteros y el nombre completo del catálogo. En la bolsa cada Microdosis usa su propia planta. Textos de lectura y de datos en computadora: 18 px o más (ya eran de 16 o más). En los campos, el rótulo va en 17 y la ayuda en 16.

## Páginas
- `pag.py`: el texto es HTML; mide dónde cae cada renglón, calma ahí la huella, pinta y mide el contraste real del 5 % peor. Parte la lámina en tramos: el primero llega con la página y los demás al bajar.
- `pa.py`, portada A, «Una sola hoja»: negativo denso de orilla a orilla.
- `pb.py`, portada B, «Contraprueba»: papel limpio, las plantas son el color y un tallo baja por toda la página cambiando de línea.
- En la línea, frascos grandes y desiguales; el nombre va afuera, de 46 a 72 px en computadora y de 30 a 50 px en celular.
- `pc.py`: Línea, Producto, Bolsa (vacía, 1, 4 y 8), Datos y Pago.
- Ronda 3: textos tapados por plantas, hojas del pedido encima del menú, «Gíralo» sobre el vidrio, etiqueta cortada; Datos y Pago se parecían (el pedido de Datos pasó a la orilla); Artritis y Revitasex repetían el brochazo (Revitasex ahora es medio sol).

## Frasco que se gira (`giro/`)
- `giro.js` (1.3 KB) llega con la página; `visor.js` (123 KB) solo al tocar. Parte de `web/src/patio/frascos.js`, sin modificarlo. `arma.mjs` lo empaqueta en `giro/listo/` (no se guarda), `poster.py` saca la imagen, `prueba.mjs` lo prueba y `video.mjs` lo graba.
- Gira hasta 65 grados a cada lado: no hay foto trasera. La etiqueta del 3D está redibujada a partir de las fotos; no es la foto.
- Se adelanta solo (baja, no abre) cuando la página ya cargó, el frasco está a la vista y no se pide ahorrar datos ni hay red 2G; en los demás, al tocar. `adelanto.mjs` lo prueba.
- Medido en celular simulado (CPU 4x, 1.6 Mb/s): 234 KB, listos a los 3.1 a 3.6 s de abrir. Ya adelantado, del toque al frasco pasan de 0.2 a 3.3 s (mediana 0.95 s en 12 tomas; en frío tarda más). Al girar, de 52 a 60 cuadros.
- La barra de acercar y cerrar va en columna a la derecha en celular; ya no toca el título.
- Se cierra con Escape o «Cerrar» y no queda ningún lienzo. Con ahorro de datos o sin WebGL: imagen con acercamiento, sin bajar el 3D (probado con `?sin3d`).

## Peso en celular simulado (CPU 4x, 1.6 Mb/s, 150 ms)
| Página | Al abrir | Recorrida | Lo principal (mediana) | Corridas |
|---|---|---|---|---|
| Portada A | 186 KB | 316 KB | 1.03 s (0.94 a 1.23) | 7 |
| Portada B | 235 KB | 363 KB | 1.21 s (0.96 a 1.33) | 7 |
| Línea | 228 KB | 328 KB | 0.91 s (0.78 a 1.00) | 7 |
| Producto | 307 KB | 472 KB | 1.22 s (1.07 a 1.30) | 7 |
| Bolsa | 73 KB | 73 KB | 0.77 s (0.62 a 0.82) | 7 |
| Pago | 71 KB | 71 KB | 0.79 s (0.63 a 0.86) | 7 |

Los estilos van dentro de la página. Producto pesa más porque adelanta el 3D después de cargar. La computadora tenía otros trabajos: en otra tanda la portada B dio 1.52 s.
Son muestras, sin el código de la tienda: el peso real se mide al pasarlas. Sin saltos y de 46 a 60 cuadros por segundo al bajar (casi todas de 56 a 60).

## Sin comprobar
- Anchos distintos de 390 y 1440, letra al 200 %, tema oscuro, toque real, pellizco en un teléfono y los cinco segundos con otras personas.
- Envío, Gracias y Rastreo no están hechos: van en el punto 5.

## Fotos traseras que faltan (los 28)
Hipertensión, Diabetes, Relax, Colitis, Gastritis, Artritis, Cálculos Biliares, Varices / Circulación, Vías Respiratorias, Depuración de Hígado, Ciclo Menstrual, Revitasex, Propóleo Natural; Revitalizador, Antioxidante, Desparasitante Herba-Clean e Inhibidor Herba-Clean 13+1; Cannabidiol 100 mg y 1000 mg; Aromazen Canela, Lavanda, Menta y Romero; Ungüento Analgésico CBD, Desodorante de Coco en stick y roll-on, Crema Corporal Humectante, Lubrisex Natural. También faltan las medidas de cada frasco.

## Para que André decida (no está hecho)
Armar cajas, guardar la impresión, suscripciones y surtir frasco por frasco.

## Panel (`web/src/panel`, 2027-01-01)
Papel frío, tinta y los cinco pigmentos; fuera la crema, la cenefa de azulejo y las tarjetas. Cada rol tiene su pigmento (administración morado, ventas rosa, almacén verde azulado) y su propio Hoy:
- **Administración:** el pedido que sigue ocupa la hoja; ventas de hoy contra ayer a la misma hora en dos franjas; los frascos que se acaban, con el pigmento bajando según las existencias.
- **Ventas** (`Turnos.tsx`): una conversación por pedido. Lo que pidió y pagó la persona a la izquierda; lo que toca, a la derecha. Abre con la que más lleva esperando.
- **Almacén** (`Surtido.tsx`): qué juntar, sumado de los pedidos en pantalla, con la cantidad como lo más grande; luego cada caja, las etiquetas y lo que se acaba.
- **Cliente:** en la ficha del panel y en su cuenta, cada compra es una impresión que se revela con el pedido. «Volver a comprar» usa el precio y las existencias de hoy.
- `Espera.tsx`: la franja se alarga y pasa de amarillo a rojo en tres días, siempre con «Pagado hace…».
- Etiqueta de envío: nombre y código postal se leen a un metro.
- En la demostración se puede cambiar de rol.
