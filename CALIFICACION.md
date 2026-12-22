# Calificación de Sumar Herbal

Versión calificada: `a463758`, 2026-12-22. Comparada con la publicada `af00bc3`.

- **Nota A (medida, la pongo yo con evidencia): 79 de 100.** Meta: 95.
- **Nota B (gusto, la pone un calificador ajeno que solo ve capturas): 79 de 100.** Meta: 90. No se alcanzó en las tres rondas permitidas.

## Nota A

| Rubro | Puntos | Evidencia |
|---|---|---|
| Carga (20) | 15 | En vivo, Lighthouse de celular: portada 99, catálogo 94 (meta 95), ficha 97. Accesibilidad, prácticas y SEO en 100, TBT menor a 200 ms y CLS casi 0. El LCP no cumple en catálogo (3.0 s) ni en ficha (2.6 s); la meta es 2.5 |
| Fluidez (20) | 6 | Mejor que antes, pero no llega a las metas. En vivo: 13 a 16 cuadros al desplazar en celular con CPU 4x (meta 30), 49 en computadora (meta 55), INP de 256 a 336 ms (meta 200) y más de 50 tareas de más de 50 ms |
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
