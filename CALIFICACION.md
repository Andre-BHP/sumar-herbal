# Calificación de Sumar Herbal

Versión calificada: `a463758`, 2026-12-22. Comparada con la publicada `af00bc3`. La fluidez se volvió a medir después: ver «Fluidez, segunda vuelta».

- **Nota A (medida, la pongo yo con evidencia): 87 de 100.** Era 79; solo cambió Fluidez, de 6 a 14. Meta: 95.
- **Nota B (gusto, la pone un calificador ajeno que solo ve capturas): 79 de 100.** Meta: 90. No se alcanzó en las tres rondas permitidas.

## Nota A

| Rubro | Puntos | Evidencia |
|---|---|---|
| Carga (20) | 15 | En vivo, Lighthouse de celular: portada 99, catálogo 94 (meta 95), ficha 97. Accesibilidad, prácticas y SEO en 100, TBT menor a 200 ms y CLS casi 0. El LCP no cumple en catálogo (3.0 s) ni en ficha (2.6 s); la meta es 2.5 |
| Fluidez (20) | 14 | En vivo: 47 a 48 cuadros de página y 48 a 51 del 3D en celular CPU 4x (meta 30), 58 en computadora (meta 55), INP de 120 a 160 ms (meta 200), tarea mayor al saltar de 129 a 138 ms (meta 200). Menos 6: el 3D en computadora dibuja 46 a 47 y no 55, quedan 14 a 20 tareas de más de 50 ms y no se ha probado en un teléfono real |
| Funciona todo (20) | 18 | 40 de 40 pruebas de recorrido; 26 pasos como cliente por combinación, sin errores de consola ni 404. Menos 2: PayPal, Stripe y los correos solo se probaron simulados, faltan las llaves |
| Accesible (15) | 15 | axe sin violaciones, teclado completo, foco visible, movimiento reducido y zoom de 200 % |
| Se adapta (15) | 15 | 360, 390, 768, 1024, 1440 y 1920 sin desplazamiento horizontal ni cortes |
| Orden (10) | 10 | 69 pruebas unitarias y de integración, tipos y ESLint limpios, README con licencias, sin secretos ni emojis |

### Medidas, publicada contra nueva

Mismo turno, misma computadora, una detrás de otra. La máquina estaba compartida con otras sesiones, así que las cifras absolutas pueden salir mejor con ella libre.

| Medida | Publicada | Nueva |
|---|---|---|
| Cuadros al desplazar, celular CPU 4x | 12 y 11 | 17 y 15 |
| Cuadros en reposo, celular CPU 4x | 21 y 18 | 33 y 24 |
| Cuadros al desplazar, computadora | 38 y 38 | 50 (una corrida; antes 51 y 47) |
| Tareas largas, tocando el tercer patio | 70 y 69; mayor 223 y 319 ms | 61 y 58; mayor 186 y 123 ms |
| Tareas largas, tocando Aromaterapia | 70 y 63; mayor 1055 y 816 ms | 56 y 55; mayor 911 y 1074 ms |
| INP | 328 a 472 ms | 192 a 280 ms |
| Lighthouse portada, celular (8 corridas) | 98, LCP 2.5 a 2.6 s | 98 a 99, LCP 2.3 a 2.4 s |
| Lighthouse catálogo, celular (5 corridas) | 89, LCP 3.7 s, TBT 89 ms | 96, LCP 2.3 s, TBT 175 ms |
| LCP de la ficha, celular (15 corridas) | mediana 2.9 s, de 2.4 a 3.8 | mediana 2.8 s, de 2.2 a 4.0 |

- La ficha salta mucho entre corridas. En una tanda anterior de 5 la nueva salió peor (3.3 contra 2.5 s); con 15 quedan iguales. No es una mejora.
- El TBT del catálogo salió más alto en esa tanda; en otra fue 137 contra 148 ms. Sigue bajo la meta de 200.
- **Tirón sin resolver:** al saltar a Aromaterapia en un celular lento la página se detiene cerca de un segundo, en las dos versiones. Quitar texturas y sombras no lo bajó; falta encontrar la causa.

### Ya publicada, medida en vivo (2026-12-22)

Recorrido completo en https://andre-bhp.github.io/sumar-herbal/ a 360 y 1440 px, claro y oscuro: 104 pasos, 0 con defecto.

| Página | Lighthouse | LCP | TBT |
|---|---|---|---|
| Portada, celular (5 corridas) | 99 | 1.9 s | 0 ms |
| Catálogo, celular (5 corridas) | 94 | 3.0 s, de 1.7 a 3.6 | 91 ms |
| Ficha, celular (5 corridas) | 97 | 2.6 s, de 1.6 a 2.9 | 56 ms |
| Portada, computadora (3 corridas) | 100 | 0.5 s | 0 ms |

| Fluidez en vivo | Resultado |
|---|---|
| Celular CPU 4x (3 pares de corridas) | 13 a 16 cuadros al desplazar, 22 a 28 en reposo |
| Computadora (2 corridas) | 49 al desplazar, 60 en reposo |
| Tareas largas, tocando el tercer patio | 52 a 62; mayor de 140 a 212 ms; INP de 272 a 336 ms |
| Tareas largas, tocando Aromaterapia | 58 y 69; mayor 701 y 1003 ms; INP 256 y 312 ms |

Una primera corrida dio 47 cuadros y una sola tarea larga. No se repitió en las tres siguientes, así que no cuenta. Todo esto es un celular simulado en esta computadora: falta probar en un teléfono real.

## Fluidez, segunda vuelta (2026-12-22)

Comparada con `a463758`, en corridas alternadas, celular de 390 px con CPU 4x. Todo es un celular simulado en esta computadora: **falta un teléfono real**.

### Causa, con el perfil de Chrome

| Momento | Qué se lleva el tiempo |
|---|---|
| Saltar a Aromaterapia | No era el 3D, ni los shaders, ni las texturas. El catálogo completo (28 piezas) se acomodaba y pintaba en un solo cuadro al acercarse: estilos 123 ms, acomodo 112, pintado 38, capas 24, imágenes 20 |
| Desplazar | three.js mandando el dibujo desde el hilo de la página: cerca de 1840 de 4146 ms (45 %), de ellos 486 en subir uniformes |
| Primer desplazamiento | La página esperaba hasta 315 ms a la tarjeta de video, que preparaba sus programas (vidrio, grano, sombras) al pintar el primer panel |
| Tocar un patio | El enlace de Next hacía una navegación completa y repintaba la página: unos 60 ms |

### Qué se hizo, un cambio a la vez

| Cambio | Resultado | Quedó |
|---|---|---|
| 3D en un worker (OffscreenCanvas); si el navegador no puede, como antes | Hilo de la página ocupado en el salto: de 3524 a 1768 ms | Sí |
| Catálogo armado por piezas en ratos libres, y el toque sin pasar por Next | Tareas largas: de 53-59 a 14-15 | Sí |
| Cada pieza se pinta solo al acercarse | Tarea mayor al saltar: de 281-305 a 105-169 ms | Sí |
| Panel invisible que prepara la tarjeta de video mientras carga el 3D | Pintado más largo en la tarjeta: de 161-316 a 33-38 ms | Sí |
| Dos cuadros en cola en la tarjeta de video | 3D en computadora: de 26-28 a 44-47 cuadros | Sí |
| Guardar alturas en vez de leerlas en cada desplazamiento | Sin diferencia en 4 pares | No, se quitó |

### Antes y después

| Medida | Meta | Publicada `a463758` | Nueva |
|---|---|---|---|
| Celular al desplazar, cuadros de la página | 30 | 12, 12, 13 y una corrida de 55 | 45 a 48 |
| Celular al desplazar, cuadros del 3D | 30 | 9, 9, 10 y 19 | 47 a 50 |
| Computadora al desplazar, cuadros de la página | 55 | 48 a 52 | 58 a 59 |
| Computadora al desplazar, cuadros del 3D | 55 | 17 a 22 | **44 a 48** |
| INP al tocar Aromaterapia | 200 ms | 80 a 232 ms, mediana 152 (10 corridas) | 128 a 192 ms, mediana 164 (12 corridas) |
| INP al tocar Cuidado | 200 ms | 72 a 192 ms, mediana 168 (5) | 120 a 192 ms, mediana 128 (5) |
| Tarea mayor al saltar a Aromaterapia | 200 ms | 146 a 1078 ms, mediana 815 | 107 a 174 ms |
| Tareas de más de 50 ms, tocando Aromaterapia | | 48 a 59 (dos corridas de 7 y 15) | 15 a 20 |
| Lighthouse celular: portada, catálogo, ficha (3 corridas) | | 98, 83, 91 | 98, 84, 91 |

- **Ya publicada (`d025f4f`), en vivo:** celular 47 a 48 cuadros de página y 48 a 51 del 3D (3 corridas); computadora 58 y 46 a 47 (2); INP 120 a 160 ms; tarea mayor al saltar 129 a 138 ms. Recorrido: 104 pasos, 0 con defecto. Lighthouse celular (3 corridas): portada 99, catálogo 92 (LCP 3.1 s, de 1.7 a 3.5), ficha 99.
- **Meta no alcanzada:** el 3D en computadora dibuja 44 a 48 cuadros; faltan 7 a 11 para 55. La página sí va a 58. El tope es la tarjeta de video de esta computadora (Intel UHD); subir más pide bajar la calidad, y André dijo «Déjalo así».
- **El INP queda empatado,** no mejoró: la diferencia de medianas está dentro del ruido. Antes se pasaba de 200 en algunas corridas (224 y 232); ahora ninguna. La publicada también tuvo corridas muy buenas (72 a 104) que la nueva no igualó.
- **Corrección:** los «49 a 50 cuadros en computadora» de arriba eran de la página, no del 3D, que solo dibujaba 14 a 22. `cuadros.mjs` ahora los cuenta por separado.
- Las primeras medidas de tareas largas incluían ruido de Playwright (hasta 140 ms); `uso.mjs` ya no lo mete.
- Chrome no frena los workers con «CPU 4x»; `cuadros.mjs` frena el worker aparte para no hacer trampa.
- Lighthouse salió más bajo que en vivo en las dos versiones por igual: la máquina estaba compartida.
- Aspecto comparado a 390 y 1440, de día y de noche: igual.
- **Sin explicar:** al tomar esas fotos la página se cayó dos veces en 1440 de noche («Page crashed»), sin saber de qué versión. En 42 cargas más, con cada versión sola y mezcladas, no volvió a pasar.

## Nota B

Cada ronda la calificó un agente distinto, de solo lectura, sin ver el código ni mi opinión. No pudo probar el movimiento: solo vio fotos fijas.

| Rubro | Ronda 1 | Ronda 2 | Ronda 3 |
|---|---|---|---|
| Impacto (15) | | 13 | 13 |
| Vivo (10) | | 7 | 8 |
| Bello y ordenado (20) | | 16 | 16 |
| Sin aire de plantilla (15) | | 12 | 12 |
| Original (10) | | 9 | 9 |
| Detalle (20) | | 14 | 14 |
| Contenido (10) | | 8 | 7 |
| **Total** | **76** | **79** | **79** |

Lo corregido después de la ronda 3 **no tiene nota**: ya no quedaban rondas. El calificador estimó «cerca de 88» si se resolvían sus cinco puntos; dos solo se resolvieron en parte (tema oscuro e ingredientes).

### Corregido

- Ronda 1: pago que se contradecía en la demostración, «Combina bien con» entre fórmulas de padecimientos, reflejos sucios en los muros, panel a la vista entre los enlaces de compra.
- Ronda 2: el catálogo abría con Hipertensión y Diabetes, puntitos blancos en los bordes del 3D, pie de noche demasiado claro, palabra partida en 360 px, pago por WhatsApp sin destacar.
- Ronda 3: rótulos borrosos, disco de la portada cortado, productos blancos teñidos de rosa, hueco y contenido neto ausente en la ficha completa, botones y puntos perdidos de noche, base del frasco de CBD tapada en celular, franja y tarjetas del pie, círculo de la bolsa recortado, quinto punto de patio cortado, rastreo que repetía «Gracias», y una frase de Nosotros sin fuente.

### Lo que queda

- **De noche, Microdosis y Cuidado se parecen.** Es el resultado de poner los colores contrarios, que pidió André. No lo cambié.
- **Faltan ingredientes en los 28 productos y presentación en 25.** No se inventan: los da la familia.
- **Nombres con padecimientos** (Hipertensión, Diabetes, Gastritis, Artritis) y «Ungüento Analgésico CBD»: los decide André.
- **Nosotros no tiene foto de Susana ni del taller.** Hace falta una foto real.
- Menores sin tocar: tres márgenes izquierdos distintos (barra, contenido y pie), y «Todos al sol» también de noche.
