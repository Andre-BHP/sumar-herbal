# Impresión de sol, segunda vuelta (muestras)

Encargo: `Ideas\ENCARGO_SUMAR_IMPRESION_DE_SOL_2.md`. Todo vive en `muestras/sol2`; la tienda (`55ea816`) no se toca.

- `especimenes.py` (Blender) y `corte.py`: 26 plantas sueltas en `esp/`, vistas a contraluz. `blender -b --factory-startup -P especimenes.py -- magu flor ...`
- `imp.py`: el motor. `Lam` = papel + pigmentos + lo que tapó la luz (`tapa`) + contrapruebas (`contra`) + gotas + lo apoyado encima (`frasco`, `prensada`, `retazo`).
- `recetas.py`: las trece Microdosis en datos (`recetas.json`) y `auto(slug, linea)` para productos nuevos.
- `formas.py`: `capturas/mano_sol2_formas.png`. `foto.mjs pagina.html salida.png ancho [escala] [alto]`.

Ocho formas: lámina, contraprueba, tira, charco, gota, lavado, retazo, doble sol. La mano de brocha seca, una vez por pantalla.
Ronda 1: se corrigió brocha pixelada, semillas rotas, contraprueba con grano de piedra y charcos con forma de papa. Ronda 2: textos encima de las formas, hijuelo parecido a la hoja de CBD, retícula pareja.

## Portadas
- `pag.py`: el texto es HTML; mide dónde cae cada renglón, calma ahí la huella, pinta, y mide el contraste real del 5 % peor. `python pa.py e m` hace la A.
- **A, «Una sola hoja»** (`pa.py`): hecha, a 1440 y 390. Lámina de 6460 px en 282 KB; en celular 241 KB la página completa a doble densidad.
