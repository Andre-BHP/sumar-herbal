# Progreso de Sumar Herbal 2.0

Plan: [`PLAN_SUMAR_HERBAL.md`](PLAN_SUMAR_HERBAL.md). Repositorio: `Andre-BHP/sumar-herbal` (público desde 2026-12-11; Pages solo publica la muestra de diseño).

## Estado (2026-12-26)

- Publicado en Pages con el panel de muestra (2026-12-26), comprobado en vivo a 390 y 1440, claro y oscuro, sin errores y con axe en cero. Decisiones en [`DECISIONES.md`](DECISIONES.md), notas en [`CALIFICACION.md`](CALIFICACION.md).
- [x] Celular: abre ligero y mide el equipo antes de encender el 3D.
- [x] Primera visita en celular sin la pausa larga (tabla abajo). **Falta el teléfono de André.**
- [x] Panel propio en `/panel`: todas las pantallas, por rol, con pruebas. Entrar 90, Hoy 90, Pedidos 89, Pedido 90, sin juez externo.
- [x] `npm run tienda` abre la tienda y el panel con un solo comando. Desde cero, 3 min; después, unos 10 s. 10 de 10 cierres sin dejar procesos ni puertos.
- [x] Catálogo en celular: LCP de 3.2 a 4.1 s baja a 2.3 a 2.4 (meta 2.5) y Lighthouse de 93 a 98 o 99, en local (tabla abajo). En vivo, mediana de 5: catálogo 99 y 1.9 s, ficha 100 y 1.7 s, portada 99 y 1.9 s.
- [x] Tocar «Agregar», filtrar o buscar apenas se ve la página ya no se pierde: se guarda y se hace una sola vez (tienda y panel). Antes se perdía 9 de 9 veces en celular lento simulado; ahora 0 de 9, también en vivo.
- [x] Panel navegable de muestra en Pages (`/panel/`), con datos inventados: no pide cuenta, no guarda y no manda nada. 72 pantallas revisadas (320, 390 y 1440) sin errores y con axe en cero.
- [x] Panel: JavaScript de Hoy y Pedidos en 149.6 kB (meta 150; una ficha de producto, 154).
- [x] Cada página se pedía dos veces en la primera visita (tienda y panel, con servidor; en Pages no pasaba). Ya se pide una.
- [ ] Panel en celular lento simulado: responde al toque entre 2.6 y 3.1 s (meta 2.5). Se ve a los 0.7 s, y lo que se toca antes se guarda y se hace.
- El 3D en computadora dibuja 46 a 47 cuadros (André: «Déjalo así»).
- Espera a André: probar `?medir=1` en su teléfono; Railway, dominio, cuentas y llaves de PayPal, Stripe y Resend; ingredientes de 28 productos y presentación de 25; textos legales; nombres con padecimientos; foto de Susana o del taller.

## Impresión de sol, segunda vuelta: tienda y panel (2027-01-01)

**Publicada en Pages el 2027-01-02** (`fbb42a2`, con el sí de André). Comprobada en vivo: 39 pantallas de tienda y panel con axe en cero, 28 páginas a 360 y 1440 en claro y oscuro sin errores, sin 404 y sin desborde, una compra de prueba completa y el frasco que se gira. Lighthouse de celular en vivo: portada 99, catálogo 93, producto 93; LCP 1.7, 1.6 y 1.7 s. La computadora iba a la mitad de su velocidad (en local, con velocidad normal: 99, 100 y 99); falta repetirlo con la máquina libre. Notas: `muestras/sol2/NOTAS.md`. Hoja de todo: `capturas/sol2_hoja.png`. Capturas a 360 y 1440: `capturas/sol2_tienda_*.png`, `capturas/sol2_panel_*.png` y `capturas/backend/`.

- [x] Tienda con la portada B, Contraprueba: portada, línea, producto, bolsa, datos, envío, pago simulado, gracias, rastreo, cuenta, Nosotros, legales, 404, agotado y sin internet.
- [x] Panel: un Hoy distinto para administración, ventas y almacén; ventas contra ayer a la misma hora; cuánto lleva esperando cada pedido, siempre con palabra; etiqueta de envío que se lee a un metro.
- [x] Cuenta del cliente: sus compras como impresiones y «Volver a comprar» con precio y existencias de hoy.
- [x] 74 pruebas unitarias, 37 de integración y 68 recorridos en verde. Nuevas comprobaciones: que la hoja del pedido se dibuje y axe en el paso de pago.
- [x] Contraste sobre el pigmento real sin faltas, claro y oscuro. Panel de 320 a 1920 px y al 200 % sin texto cortado (la lista de Pedidos se desliza dentro de su tabla).
- [x] Versión estática de Pages compilada y recorrida en local: 39 pantallas de tienda y panel, una compra y un pedido completo.
- [x] Lighthouse de celular, versión estática en local: portada 99, catálogo 99, producto 99; LCP 2.0, 1.8 y 2.2 s (la publicada hoy: 99, 99 y 100; LCP 1.8, 2.0 y 1.7 s).
- [ ] **Versión con servidor (la de Railway): Lighthouse 90, 90 y 85, LCP de 3.2 a 3.8 s (producto repetido ya aligerado: 89 y 3.5 s). No llega a 95 ni a 2.5 s.** La estática aplaza el arranque del código y la de servidor no.
- [ ] Sin probar: teléfono real, pagos reales y los cinco segundos con otras personas.
- Para que André decida (no está hecho): armar cajas, guardar la impresión, suscripciones y surtir frasco por frasco.

Contra la publicada hoy, celular simulado con CPU 4x, mediana de 3 (la publicada por internet, la nueva en local; la computadora tenía otros trabajos):

| | Publicada | Nueva |
|---|---|---|
| Portada: al abrir, recorrida | 364 KB, 1509 KB | 366 KB, 619 KB |
| Portada: cuadros por segundo, toque | 57, 120 ms | 60, 40 ms |
| Línea: recorrida, brincos, toque | 791 KB, 0.238, 176 ms | 614 KB, 0.000, 104 ms |
| Producto: al abrir | 422 KB | 355 KB (antes de aligerar, 601) |
| Producto: recorrida con el frasco 3D abierto | 564 KB | **584 KB (peor; antes 870). El 3D pesa unos 190 KB; quien no toca el frasco no los baja al pasar** |
| Producto: cuadros por segundo | 58 | 60 |
| Producto: toque (meta 200 ms) | 200 ms | 96 ms (antes 344) |

Cómo se aligeró: la letra de la etiqueta 3D lleva solo lo que usa (82 a 29 KB; las 28 etiquetas comparadas, iguales), el 3D baja cuando el frasco lleva 5 s a la vista, se le acerca el ratón o se toca, los enlaces del pie ya no bajan el panel, y la bolsa se arma en el cuadro siguiente al toque (de 320 a 56 ms).

Segundo repaso (2027-01-02): los relacionados y el frasco chico bajaban una imagen del doble de lo que se ve; deslizar el dedo sobre el frasco ya no enciende el 3D (se abre al tocarlo o jalarlo de lado), y después de un toque rápido ya no se queda dibujando sin parar. En computadora, recorrida 667 contra 564 KB. En los pasos del pedido, lo ya cumplido dice «Pedido recibido» y «Preparado».

## Impresión de sol, segunda vuelta (2026-12-31)

Solo muestras en `muestras/sol2`; la tienda no se tocó y nada se ha subido. Notas: `muestras/sol2/NOTAS.md`.

- [x] Ocho formas y trece Microdosis distintas: `capturas/mano_sol2_formas.png`
- [x] Dos portadas completas, a 390 y 1440: `capturas/mano_sol2_2.png` y `mano_sol2_3.png`
- [x] Línea, Producto, Bolsa, Datos y Pago: `capturas/mano_sol2_1.png`, `mano_sol2_4.png` a `mano_sol2_6.png`
- [x] Frasco que se gira: `capturas/mano_sol2_giro.mp4`
- [x] Pruebas de silueta y comparación: `capturas/mano_sol2_7.png` y `mano_sol2_compara.png`
- [x] Impresiones que recordaban cuerpo, sangre o cannabis, cambiadas; línea con frascos grandes y nombre afuera; mezclas sin verde, azul ni cobre
- [x] Revisión de Arthemis: sin cucharas, nombres en la portada B, título sin letras tapadas, barra del giro, 3D adelantado, textos y nombres del catálogo
- [x] **André escogió la portada B, Contraprueba (2026-12-31).** Después: resto de la tienda y panel.
- Espera a André: fotos traseras y medidas de los 28 productos.

## Impresión de sol, paso 2: la tienda (2026-12-31)

Rama local `impresion-de-sol`, sin subir ni publicar. Hoja: `capturas/mano_sol_2.png`.

- [x] Portada, línea, producto, búsqueda, bolsa, datos, envío, pago simulado, gracias, rastreo, cuenta, Nosotros, legales, 404, vacíos y sin internet.
- [x] Claro y oscuro, de 320 a 1920 px sin texto cortado, y al 200 % en celular.
- [x] 74 pruebas unitarias, 37 de integración y 68 recorridos en verde. La del 3D en la portada se cambió por una de la portada nueva y se agregó la de sin internet.
- [x] axe sin violaciones; contraste sobre pigmento de 4.6 o más; zonas de toque de 48 px.
- [x] Contra la publicada, celular lento simulado: portada recorrida de 1603 a 715 KB y de 47 a 58 cuadros por segundo; la línea ya no brinca (0.238 a 0.001).
- Peor que la publicada: portada al abrir 394 contra 363 KB y LCP 1.16 contra 0.94 s; producto al abrir 446 contra 419 KB y LCP 1.33 contra 1.27 s; toque en producto 192 contra 152 ms. Todo dentro de la meta (2.5 s y 200 ms).
- [ ] La hoja 2 no quedó aprobada: André la vio muy simple. Sigue la segunda vuelta; el panel espera.
- [ ] Sin probar en un teléfono real ni con pagos reales.

## Impresión de sol, paso 1 (2026-12-31)

Rama local `impresion-de-sol`, sin subir. Hoja: `capturas/mano_sol_1.png`. Notas: `muestras/sol_dic31/NOTAS.md`.

- [x] Letra: Shippori Mincho y Sofia Sans, las dos con licencia OFL.
- [x] Seis plantas con sombra calculada en Blender y doce manos de brocha.
- [x] Portada, Producto y Panel de hoy, a 390 y 1440, en imágenes fijas.
- [x] Contraste contra el pigmento que cada renglón tiene detrás: el más bajo, 4.7 (meta 4.5).
- [x] Arthemis revisó la hoja.
- [ ] André decide si el patio 3D se queda. Su código sigue intacto.

## Tres caminos de diseño (2026-12-30)

Segunda ronda: la primera se tiró por caricaturesca y se empezó de cero.

- [x] Camino 1, Capas de cal: `capturas/mano_dic30_1.png`
- [x] Camino 2, Impresión de sol (recomendado): `capturas/mano_dic30_2.png`
- [x] Camino 3, La mesa de trabajo: `capturas/mano_dic30_3.png`
- [x] Lo de hoy al lado: `capturas/mano_dic30_actual.png`
- [x] Paneles en siluetas, uno por cada una de las cuatro cuentas que ya existen: `capturas/mano_dic30_paneles.png`
- [x] **André eligió Impresión de sol** (2026-12-31). Son imágenes fijas: la tienda y el panel publicados no cambiaron y nada de esto se ha subido. Notas en `muestras/vuelta_dic30/NOTAS.md`.
- [x] Letra nueva y plantas en Blender: ver la sección de arriba.
- [ ] André decide si el patio 3D se queda: hoy no aparece en ninguno de los tres caminos.

## Primera visita en celular (2026-12-26)

Pausa más larga al empezar a bajar, con navegador recién abierto y celular simulado en esta computadora. Cinco corridas de cada una, alternadas.

| | Corridas | Mediana | Meta |
|---|---|---|---|
| Publicada | 167, 399, 467, 500, 467 ms | 467 ms | 200 ms |
| Nueva | 167, 183, 150, 350, 167 ms | 167 ms | 200 ms |

Una de las cinco (350 ms) no cumple. La portada aparece igual de rápido: 0.66 s antes, 0.68 s ahora.

**Causa:** al primer desplazamiento la tarjeta de video preparaba de golpe 39 programas de dibujo, sobre todo sombras. Eso era 582 de 750 ms. No es GitHub Pages: otra página en el mismo equipo no se detiene, y sin 3D la pausa seguía.
**Arreglo:** lo que está bajo la portada se pinta por partes, una cada cuatro cuadros, mientras la persona ve la portada. Al terminar queda idéntico.

## Catálogo y ficha en celular (2026-12-26)

Lighthouse de celular, 6 corridas de cada una, alternadas, en esta computadora.

| | Antes | Ahora | Meta |
|---|---|---|---|
| Catálogo, LCP | 3.2 a 4.1 s | 2.3 a 2.4 s | 2.5 s |
| Catálogo, Lighthouse | 92 a 93 | 98 a 99 | 95 |
| Ficha, LCP | 2.5 a 2.9 s | 2.2 a 2.3 s | 2.5 s |
| Ficha, Lighthouse | 98 | 99 | 95 |
| Ficha, «Agregar» ya responde | 2.42 s | 2.57 s | |

**Causa:** el HTML llevaba otra copia del CSS dentro de los datos de React, y React se pedía antes de que se viera algo: les quitaba la conexión a las letras y las fotos.
**Arreglo:** los datos salen del HTML (el catálogo baja de 42 a 21 kB comprimido) y React se pide cuando ya se vio la página, o con el primer toque. El diseño no cambia. A cambio, la ficha responde 0.15 s después. Solo aplica a la versión de Pages.

## 3D en celular (2026-12-23)

Queja de André: «en el celular carga demasiado lento el 3d de sumar». Tiempo desde abrir la página hasta ver el 3D, mediana de 3 corridas, celular simulado de 390 px en esta computadora. **La emulación no imita la tarjeta de video de un teléfono: falta el teléfono de André.**

| Caso | Antes | Ahora | Meta |
|---|---|---|---|
| Sin tocar nada | no aparecía | 1.9 s | 2.5 s |
| Desplazando desde el inicio | 9.4 s | 3.1 s | 3.5 s |
| Celular lento (4G, CPU 4x) | 9.8 s, con un toque | 3.6 s, sin tocar | 5 s |
| Segunda visita | 4.4 s, con un toque | 1.1 s, sin tocar | 1.5 s |

Por etapa, milisegundos desde abrir (antes con un toque, ahora sin tocar nada; tomada en `dfba43e`, unos 0.2 s más rápida que la versión final ese día):

| Etapa | Antes | Ahora | Qué cambió |
|---|---|---|---|
| Hilo del 3D en marcha | 3426 | 329 | Empieza al terminar de cargar, antes que React |
| Reflejos | 3665 | con la descarga | Vienen calculados (69 KB) |
| Piezas y frascos armados | 4334 | 1390 | Etiquetas chicas primero, se afinan después |
| Programas de la tarjeta de video | 5965 | 1410 | Se piden al inicio y todos los frascos comparten uno |
| Texturas subidas | 8045 | 1418 | Menos y más chicas |
| Primer cuadro | 9104 | 1666 | |
| Listo | 9231 | 1711 | |

| Otras medidas (publicada y nueva en corridas alternadas) | Antes | Ahora |
|---|---|---|
| Pausa más larga al recorrer la portada, celular CPU 4x, computadora libre (3 corridas) | 567 a 750 ms | 133 a 167 ms |
| Lo mismo con la computadora ocupada (4 corridas) | 717 a 917 ms | 283 a 367 ms |
| Lo mismo en computadora, de noche | 700 a 900 ms | 84 a 217 ms |
| Tarea más larga ya con el 3D abierto, CPU 4x (mediana de 6) | 167 ms | 143 ms |
| Lighthouse de celular: portada, catálogo, ficha (mediana de 3) | 97, 84, 98 | 98, 86, 97 |
| Cuadros por segundo del 3D al desplazar, celular CPU 4x y computadora | 44 y 41 | 46 y 42 |
| Memoria de video en celular | 719 MB | 312 MB (la meta era 300) |
| Memoria de video en computadora | 870 MB | 657 MB |

En vivo, en https://andre-bhp.github.io/sumar-herbal/ (`e4f1f15`, 2026-12-24, celular simulado en esta computadora):

| Medida | En vivo | Meta |
|---|---|---|
| 3D sin tocar nada (mediana de 3) | 2.3 s (2.0 a 2.8) | 2.5 s |
| 3D desplazando | 3.2 s (3.1 a 3.4) | 3.5 s |
| 3D en celular lento | 3.9 s (3.5 a 4.9) | 5 s |
| 3D en segunda visita | 1.2 s (1.2 a 1.3) | 1.5 s |
| Tarea más larga con el 3D abierto, CPU 4x | 131 ms (114 a 156) | 133 ms |
| Pausa más larga al recorrer, celular CPU 4x | 400 a 483 ms: no se cumple | 200 ms |
| Lo mismo en computadora, de noche (2 corridas) | 167 y 464 ms: una no cumple | 200 ms |
| Lighthouse de celular: portada, catálogo, ficha | 99, 93, 98 | 95 |
| LCP: portada, catálogo, ficha | 2.1, 3.2, 2.3 s | 2.5 s |

Lo que no se cumple: la tarea más larga quedó en 143 ms en la comparación local (la meta era 133), la memoria se pasa por 12 MB, y con la computadora ocupada las pausas pasan de 200 ms. En 1 de 4 corridas con CPU 4x, desplazando sin parar antes de que el 3D terminara, abrió hasta 6.5 s después (la publicada, 8.1 a 8.7 s en las cuatro).

La tarea larga había empeorado a 199 ms en una versión intermedia: al quitar del arranque la medida de los cinco letreros, cada uno se acomodaba al destaparse su patio. Ahora se acomodan antes, uno por rato libre (`mideUno` en `Patio.tsx`).

## Fases

- [x] **S0** Repositorio, copia del backend y de las fotos, inventario en `datos/productos.csv`
- [x] **S1** Backend: PostgreSQL, seguridad, pagos (código listo; prueba en sandbox pendiente de credenciales), stock apartado, envío, correos y pruebas
- [x] **S2** Fotos uniformes (29 productos en AVIF y WebP, 3 tamaños) y láminas botánicas propias en SVG
- [x] **S3** `DESIGN.md` y wireframes en `docs/wireframes/`
- [x] **S4** Inicio, catálogo y producto (Angular 22, prerender de 30 rutas)
- [x] **S5** Carrito, checkout con PayPal y Google Pay (Stripe), confirmación, rastreo y cuenta. Probado de punta a punta con pago simulado local; falta sandbox real (credenciales)
- [x] **S6** Administración, legales, nosotros, SEO (sitemap, robots, JSON-LD), manifiesto, axe, Lighthouse y pruebas de recorrido. Lighthouse móvil 90 a 93 (meta 95 no alcanzada todavía)
- [ ] **S7** Despliegue a producción
- [ ] **S8** Momentos firma y pulido
- [ ] **S9** Arma tu kit, guía de bienestar, chat y 404

## Cambio de stack (2026-11-18, ADR 0002)

- [x] **S1b** Next.js 16.4.6 con Payload 3.94.0 en `web/`: colecciones, SQL atómico, rutas `/api/tienda/*`, PayPal, Stripe, Resend y pruebas.
- [x] **Backend completo y panel** (2026-12-12, `PLAN_BACKEND.md`): siete estados con historial, cupones, envío por zona, cuentas con direcciones, presentaciones, roles admin/ventas/almacén con bitácora, tablero, comprobante y etiqueta imprimibles, Excel, límite de peticiones y tema del panel claro y oscuro. Guía en `DESPLIEGUE.md`.
- [x] **Diseño «El patio» en la tienda real** (2026-12-12): la muestra D (escena 3D con three.js, cinco patios con nichos, «Todos al sol», ficha que gira, bolsa, tema claro y oscuro con la gota de tintura) ahora es la portada de `web/`, con productos, precios y existencias de la base y el carrito real. Catálogo, ficha, pago, cuenta, rastreo, nosotros, legales y 404 usan la misma piel. `scripts/patio.py` copia los módulos de `muestras/_fuente/patio/` y convierte retratos, fotos y fuentes.
- `backend/` y `frontend/` pasaron a `legado/` sin borrarse. Las fases S1 a S6 de abajo describen el legado.
- Payload 3.94 exige Node 24.22.3 o más; en esta máquina se usa el Node portable de `%USERPROFILE%\.node\24.22.3`.
- La base local ahora se llama `tienda` y se crea en UTF-8. La vieja `sumar` (WIN1252, estados anteriores) quedó intacta en el mismo clúster.

## Última subida

Fluidez, 2026-12-22 (código `d025f4f`): el 3D corre en un worker, el catálogo se arma por piezas y la tarjeta de video se prepara antes. Celular lento de 12 a 47 cuadros; el tirón de un segundo al saltar a Aromaterapia baja a 0.14 s. Causa y tabla en `CALIFICACION.md`.

Anterior: 3D más ligero y nítido, catálogo desde el HTML, ficha, pie, pago de prueba y tema oscuro corregidos, 2026-12-22 (código `a463758`). Recorrido en vivo: 104 pasos, 0 con defecto. Fluidez aún bajo la meta.

Anterior: La portada ya no se congela con el primer toque, 2026-12-22 (commit `af00bc3`). GitHub Pages no era la causa: responde en 30 a 130 ms. Al pasar React y el 3D a la primera señal (`9a2ca55`), todo el armado del patio caía sobre el primer toque; Lighthouse daba 99 porque nunca toca la página.

Medido en la publicada, del primer toque al 3D:

| Caso | Antes (`3623149`) | Después (`af00bc3`) |
|---|---|---|
| Celular: página trabada en total | 2.9 a 4.3 s | 0.3 a 0.6 s |
| Celular: pausa más larga | 1.5 a 2.6 s | 0.07 a 0.14 s |
| Escritorio: página trabada en total | 1.2 a 1.8 s | 0.1 a 0.2 s |
| Celular lento (4G, CPU 4x): el 3D aparece a los | 31 s | 13 s |
| Celular lento: pausa más larga | 17.8 s | 0.8 s |
| Celular: el 3D aparece a los | 5.6 a 7.0 s | 5.7 a 7.2 s |
| Escritorio: el 3D aparece a los | 1.5 a 2.2 s | 4.9 a 5.6 s |

En escritorio el 3D tarda más en aparecer: se arma por partes para no trabar. Mientras tanto se ve la foto fija del mismo patio y todo responde.

Lighthouse de celular en la publicada. El «antes» de las páginas de adentro es una sola corrida, así que parte de la diferencia puede ser ruido; el «después» es la mediana de 3 (Rastrear, de 2):

| Página | Antes | Después |
|---|---|---|
| Portada | 99 | 99, LCP 2.1 s, TBT 0 ms |
| Catálogo | 69 | 91, LCP 2.8 s, TBT 241 ms |
| Producto | 77 | 90, LCP 3.0 s, TBT 258 ms |
| Checkout | 62 | 93, LCP 2.8 s, TBT 197 ms |
| Nosotros | 83 | 100, LCP 1.7 s, TBT 53 ms |
| Cuenta | 73 | 95, LCP 2.8 s, TBT 78 ms |
| Rastrear | 78 | 99, LCP 2.3 s, TBT 66 ms |

El catálogo dio 65 (TBT 1.2 s) en otra tanda, con la máquina más ocupada. Escritorio: portada y catálogo en 100.

- `crearPatio` es asíncrona: los programas de reflejos y sombras se compilan en paralelo, sin esperar en la página; texturas, plantas y etiquetas se hacen en pedazos. Comparada con la anterior en claro, oscuro y celular: se ve igual, con las mismas llamadas de dibujo.
- La mancha del cambio de tema se dibuja en un worker (trababa unos 300 ms en todas las páginas).
- Stripe (283 KB) se baja al llegar al paso 2 del checkout. Las fotos de la bolsa y del 404 se piden al verse.
- En la demostración, `canonical` apuntaba a `localhost`; ya lleva la dirección de Pages.
- Pruebas: 69 unitarias y de integración. De recorrido, 39 de 40 en la primera pasada; falló la del panel con dos tandas a la vez, y sola pasó 4 de 4. En la publicada: 0 errores, 0 404, axe sin violaciones, sin scroll horizontal, ninguna llave.
- Guiones para medir en `web/scripts/medir/`.

Sin cumplir o sin confirmar:
- LCP simulado de 2.8 a 3.0 s en catálogo, producto, checkout y cuenta (meta 2.5).
- TBT de 241 ms en catálogo y 258 en producto (meta 200).
- Cuadros por segundo: había otras sesiones usando la tarjeta de video. Alternadas con la versión anterior y con el orden invertido salen parejas, pero falta la cifra absoluta con la máquina libre.
- Un salto de diseño de 0.12 en Rastrear salió en una medición y no se repitió en las demás.
- ESLint no corre: su configuración truena al cargar.

Capturas en `capturas/publicada/entrada/`.

## Subida anterior: portada sin React y 3D sin tirones (2026-12-20)

Portada de Pages sin React hasta la primera señal y 3D sin tirones al desplazar, 2026-12-20 (commits `9a2ca55`, `9e9e6c2` y `3623149`). Mediciones en la publicada, mediana de 3:

| Medida | Antes (`287d483`) | Después (`3623149`) | Meta |
|---|---|---|---|
| Celular calibrado (CPU 2x) | 85, LCP 3.6 s, TBT 276 ms | 99, LCP 2.0 s, TBT 0 ms | 90 o más |
| Celular sin calibrar | 67 a 72 | 99, LCP 2.0 s, TBT 0 ms | 90 o más |
| Escritorio | 95 a 100 | 100, LCP 0.5 s | 95 o más |
| CLS | 0.000 | 0.000 | menos de 0.1 |
| HTML de la portada | 341 KB | 149 KB | |
| 3D celular, CPU 4x | 30 a 33 cuadros | 35 a 37 | 30 o más |
| 3D escritorio, en movimiento | 49 a 51 | 52 a 53 | 55 (no se llega) |
| Llamadas de dibujo por cuadro (celular) | 373 | 143 a 169 | |
| Tareas largas al desplazar 3 s, CPU 4x | 27 a 33, la mayor hasta 1.1 s | 3, la mayor 61 a 247 ms | ninguna |
| INP aproximado, CPU 4x / 1x | 120 a 350 ms / 72 ms | 128 a 152 ms / 80 ms | menos de 200 ms |

- La portada llega como HTML y CSS y se ve igual. React (con el 3D, la bolsa y el tema) arranca con la primera señal: mover, tocar, teclear, desplazar o enfocar. Si alguien toca un botón antes de tiempo, el toque se repite al terminar. Los datos de React (188 KB) van en un archivo aparte.
- 3D, según el perfil de Chrome con CPU 4x:
  - los materiales de sombra y la geometría de lo oculto se compilaban y subían a la GPU a medio desplazamiento (tareas de 1 s). Ahora se precalientan antes del primer cuadro;
  - muros, pisos, pedestales y escalones se unen en una malla por material;
  - en celular el pase de sombras se rehace uno de cada tres cuadros.
- Escritorio queda en 52 a 53 cuadros: el límite es la GPU (desenfoque de 22 muestras y MSAA). Bajarlos cambia cómo se ve; no se tocó.
- e2e 40/40; en la publicada: 0 errores, 0 404, axe sin violaciones, sin scroll horizontal, ninguna llave.

## Pages: demostración y rendimiento (2026-12-19)

https://andre-bhp.github.io/sumar-herbal/ abre la tienda; las muestras A, B y C están en `archivo/muestras/`. Se construye con `web/scripts/demo-pages.mjs` en cada push a `main` que toque `web/`.

Medido en la página publicada (`400becb`, Lighthouse 12.8 local en Edge, mediana de 3; JSON en `capturas/optimizacion/pub6-*`). El equipo corrió a la mitad de su velocidad (benchmarkIndex 970 a 1170 contra 2480 antes, con OneDrive sincronizando), así que se da también la corrida calibrada (CPU 2x en vez de 4x, lo que indica Lighthouse para ese índice):

| | Antes (muestra d) | Ahora, calibrado | Ahora, sin calibrar |
|---|---|---|---|
| Celular, puntaje | 25 | 83 a 87 | 67 a 72 |
| Celular, LCP simulado | 12.1 s | 3.3 a 3.5 s | 3.5 a 3.7 s |
| Celular, TBT | 21.2 s | 0.26 a 0.31 s | 0.74 a 0.98 s |
| CLS | 0 | 0.001 | 0.001 |
| Escritorio | 38 | 95 a 100 (LCP 0.7 a 0.8 s) | |
| DOM inicial | 1 372 nodos | 565 | |
| 3D celular, CPU 4x | sin medir | 33 a 40 cuadros | |
| 3D escritorio (Intel UHD) | sin medir | 52 a 54 en movimiento, 41 a 43 en reposo | |

Sin cumplir: celular 90 o más y LCP simulado menor de 2.5 s. En el navegador real el titular pinta en 0.3 a 0.9 s; el LCP simulado arrastra el arranque de React y Next y las letras. Probado sin efecto claro: armar el patio en el navegador (revertido), quitar la precarga de letras, posponer los scripts de Next al primer cuadro (se dejó: no daña).

Verificado en la publicada (360 y 1440 px, claro y oscuro, con y sin movimiento reducido): consola sin errores, ningún 404, axe WCAG 2 AA sin violaciones, sin scroll horizontal, ninguna llave. Capturas en `capturas/publicada/` (más `1440-detalle-*`: desodorante, plantas, gota del tema y trazos).

Cartas: dis-140, dis-053 y dis-059 hechas; dis-152 (semitono), dis-153 (curvas de nivel) y dis-149 (trazos en «Todos al sol») con código propio; dis-147 es instalar React Bits (no se usan librerías de interfaz); dis-148 (laminillas) y dis-151 (listones de vidrio) pedirían un tercer lienzo animado y competirían con el 3D; dis-150 (dial de cometa) no tiene lugar en una tienda (una cantidad se elige mejor con más y menos).

## Qué sigue

S7: despliegue a Railway cuando André lo ordene. Guía en `DESPLIEGUE.md` (la de `docs/despliegue.md` es del legado). Bloqueado por cuentas y credenciales (ver abajo).

## Bloqueos y pendientes de André

1. **Revisar `datos/productos.csv`.** Solo 28 productos tenían datos en el sitio anterior (el catálogo decía 49). Faltan precios de la crema de 500 g, presentaciones e ingredientes de todos, y los 20 productos que no aparecen (filas `FALTANTE`). Las descripciones propuestas ya están escritas como apoyo al bienestar.
2. **Seguridad del repositorio anterior.** `Andre-BHP/sumar-herbal-backend` es público y contiene una ruta `/api/admin/setup` con tu correo y una contraseña de administrador fija, y un `JWT_SECRET` de ejemplo. Si esa contraseña o ese secreto se usan en algún lado, cámbialos. En el repositorio nuevo la ruta se quitó y el secreto ya no tiene valor por defecto.

3. **Cuentas de pago en modo de prueba.** Para probar de punta a punta en sandbox hacen falta (las creas tú; yo no creo cuentas ni escribo llaves):
   - PayPal Developer: una app *REST* en sandbox. Copia `Client ID`, `Secret` y, al crear el webhook, el `Webhook ID` en `backend/.env`.
   - Stripe en modo de prueba: llave publicable, llave secreta y el *signing secret* del webhook.
   - Al abrir ambas cuentas, declara que vendes productos con CBD y pide confirmación por escrito (ver `docs/adr/0001-google-pay-con-stripe.md`).
5. **Para S7:** cuentas de Railway y Cloudflare, el dominio (por ejemplo `sumarherbal.mx`, a nombre de tu mamá) y un correo para enviar avisos (SMTP).
6. **Textos a confirmar:** la historia en `/nosotros` (redacté un borrador; confirma que es cierto), el aviso de privacidad, términos y envíos (borradores; conviene que los revise alguien con conocimiento legal) y los tiempos de entrega (puse 1 a 2 días de preparación y 2 a 5 de entrega).
4. **Envíos:** costo general, zonas (por ejemplo, zona metropolitana de Guadalajara) y envío gratis desde qué monto. Se configuran en el panel, sección Envío.
7. **Nombres que aluden a enfermedades:** Microdosis Hipertensión, Diabetes, Gastritis y Artritis. No los cambié (no hubo orden); conviene renombrarlos por el objetivo de bienestar antes de abrir la tienda.
8. **Correo de la tienda y dominio** para Resend (`CORREO_REMITENTE` y `CORREO_TIENDA`).

## Decisiones

- [ADR 0001](docs/adr/0001-google-pay-con-stripe.md): PayPal no ofrece Google Pay a cuentas de México; Google Pay va con Stripe (ruta B) y PayPal con Orders v2.

## Capturas

Pages publicada: `capturas/publicada/{360,1440}-{claro,oscuro}[-reducido]-{inicio,3d,catalogo}.png`.

| Fase | 360 px | 1440 px |
|---|---|---|
| S3 wireframes | [ver](capturas/s3/wireframes-360.png) | [ver](capturas/s3/wireframes-1440.png) |
| S4 inicio | [ver](capturas/s4/inicio-360.png) | [ver](capturas/s4/inicio-1440.png) |
| S4 catálogo | [ver](capturas/s4/catalogo-360.png) | [ver](capturas/s4/catalogo-1440.png) |
| S5 bolsa | [ver](capturas/s5/bolsa-360.png) | [ver](capturas/s5/bolsa-1440.png) |
| S5 checkout datos | [ver](capturas/s5/checkout-datos-360.png) | [ver](capturas/s5/checkout-datos-1440.png) |
| S5 checkout pago | [ver](capturas/s5/checkout-pago-360.png) | [ver](capturas/s5/checkout-pago-1440.png) |
| S5 confirmación | [ver](capturas/s5/confirmacion-360.png) | [ver](capturas/s5/confirmacion-1440.png) |
| S6 administración, pedidos | [ver](capturas/s6/admin-pedidos-360.png) | [ver](capturas/s6/admin-pedidos-1440.png) |
| S6 administración, productos | [ver](capturas/s6/admin-productos-360.png) | [ver](capturas/s6/admin-productos-1440.png) |
| S6 administración, reporte | [ver](capturas/s6/admin-reporte-360.png) | [ver](capturas/s6/admin-reporte-1440.png) |
| S6 nosotros | [ver](capturas/s6/nosotros-360.png) | [ver](capturas/s6/nosotros-1440.png) |
| S6 aviso de privacidad | [ver](capturas/s6/legal-privacidad-360.png) | [ver](capturas/s6/legal-privacidad-1440.png) |
| S6 404 | [ver](capturas/s6/no-existe-360.png) | [ver](capturas/s6/no-existe-1440.png) |
| S4 producto | [ver](capturas/s4/producto-microdosis-relax-360.png) | [ver](capturas/s4/producto-microdosis-relax-1440.png) |
| Patio, portada claro | [ver](capturas/patio/portada-claro-360.png) | [ver](capturas/patio/portada-claro-1440.png) |
| Patio, portada oscuro | [ver](capturas/patio/portada-oscuro-360.png) | [ver](capturas/patio/portada-oscuro-1440.png) |
| Patio, microdosis | [ver](capturas/patio/patio-microdosis-claro-360.png) | [ver](capturas/patio/patio-microdosis-claro-1440.png) |
| Patio, aromaterapia oscuro | [ver](capturas/patio/patio-aromaterapia-oscuro-360.png) | [ver](capturas/patio/patio-aromaterapia-oscuro-1440.png) |
| Patio, todos al sol | [ver](capturas/patio/todos-al-sol-claro-360.png) | [ver](capturas/patio/todos-al-sol-claro-1440.png) |
| Patio, catálogo completo | [ver](capturas/patio/catalogo-claro-360.png) | [ver](capturas/patio/catalogo-claro-1440.png) |
| Patio, ficha de producto | [ver](capturas/patio/producto-claro-360.png) | [ver](capturas/patio/producto-claro-1440.png) |
| Patio, pago oscuro | [ver](capturas/patio/checkout-oscuro-360.png) | [ver](capturas/patio/checkout-oscuro-1440.png) |
| Backend, checkout con cupón | [ver](capturas/backend/01-checkout-cupon-360.png) | [ver](capturas/backend/01-checkout-cupon-1440.png) |
| Backend, pago con tarjeta o PayPal | [ver](capturas/backend/02-checkout-pago-360.png) | [ver](capturas/backend/02-checkout-pago-1440.png) |
| Backend, pedido pagado | [ver](capturas/backend/03-pedido-pagado-360.png) | [ver](capturas/backend/03-pedido-pagado-1440.png) |
| Backend, cuenta con pedidos y direcciones | [ver](capturas/backend/04-cuenta-pedidos-direcciones-360.png) | [ver](capturas/backend/04-cuenta-pedidos-direcciones-1440.png) |
| Panel, tablero (almacén) | [ver](capturas/backend/05-panel-tablero-almacen-360.png) | [ver](capturas/backend/05-panel-tablero-almacen-1440.png) |
| Panel, pedido enviado | [ver](capturas/backend/06-panel-pedido-enviado-360.png) | [ver](capturas/backend/06-panel-pedido-enviado-1440.png) |
| Panel, comprobante | [ver](capturas/backend/07-comprobante-360.png) | [ver](capturas/backend/07-comprobante-1440.png) |
| Panel, etiqueta de envío | [ver](capturas/backend/08-etiqueta-envio-360.png) | [ver](capturas/backend/08-etiqueta-envio-1440.png) |
| Panel, bitácora | [ver](capturas/backend/09-panel-bitacora-360.png) | [ver](capturas/backend/09-panel-bitacora-1440.png) |
| Panel, tablero oscuro | [ver](capturas/backend/10-panel-tablero-oscuro-360.png) | [ver](capturas/backend/10-panel-tablero-oscuro-1440.png) |
| Backend, rastreo de pedido enviado | [ver](capturas/backend/11-rastrear-enviado-360.png) | [ver](capturas/backend/11-rastrear-enviado-1440.png) |

## Pruebas del backend (2026-12-12)

- 47 unitarias (totales, cupones, zonas, estados, permisos, límite de peticiones, Excel) y 22 de integración sobre PostgreSQL real (canje atómico de cupones, existencias, roles, bitácora, webhooks, tablero y Excel).
- 40 de recorrido con Playwright a 1440 y 360 px: invitado con cupón y tarjeta (Stripe simulado), cliente con cuenta y PayPal simulado, panel con almacén, ventas y administración, axe en el tablero y el comprobante, sin desborde horizontal.
- Con el diseño «El patio» (2026-12-12): las mismas 40 en verde, axe sin violaciones en las nueve páginas de la tienda y 28 capturas (claro y oscuro, 360 y 1440) sin desborde horizontal, con la escena 3D encendida. `tests/e2e/capturar-patio.mjs` las repite.

## Calidad (S6, local)

| Página | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP simulado |
|---|---|---|---|---|---|
| Inicio | 92 | 100 | 100 | 100 | 3.1 s |
| Catálogo | 90 | 100 | 100 | 100 | 3.4 s |
| Producto | 91 | 100 | 100 | 100 | 3.1 s |
| Nosotros | 93 | 100 | 100 | 100 | 2.9 s |

Lighthouse 12 móvil (4G lenta simulada, CPU x4) sobre el servidor local con brotli; reportes en `capturas/lighthouse/`. **Pendiente:** rendimiento 95 y LCP menor a 2.5 s. Lo que queda es el JS base de Angular (unos 90 KB comprimidos) que el simulador cuenta antes del primer pintado; se vuelve a medir sobre Cloudflare en S7 y, si sigue abajo, se prueba hidratación incremental.

- axe sin violaciones en 9 páginas y en la administración, a 1440 y 360 px.
- Sin desborde horizontal a 360 px en todas las páginas medidas.
- `prefers-reduced-motion` apaga traslaciones, el vuelo a la bolsa y el dibujo de la lámina.
- 31 pruebas de pytest y 28 de recorrido (Playwright) en verde.
- PWA: manifiesto e íconos. No agregué *service worker*: con páginas prerenderizadas y precios que cambian, un caché fuera de control serviría fichas viejas. Se puede sumar en S8 con estrategia de red primero.

## Notas de S5

- Checkout en 3 pasos (datos, envío, pago), compra como invitado, apartado de 15 minutos visible.
- PayPal con los botones del JS SDK; Google Pay y tarjeta con el Express Checkout Element y el Payment Element de Stripe. El navegador solo manda el folio.
- `PAGOS_SIMULADOS=1` (solo desarrollo; el backend se niega a arrancar con eso en producción) permite probar el recorrido completo sin credenciales.
- Pruebas de recorrido con Playwright sobre Edge (`npm run e2e`): compra y pago, rastreo, cuenta nueva y axe en 6 páginas, a 1440 y 360 px. 18 en verde.

## Notas de S2 a S4

- `fotos/procesar_fotos.py` quita fondos opacos y pedestales de madera, centra en 4:5 con la misma altura y sombra, y exporta AVIF y WebP a 360, 720 y 1080 px.
- Fotos que conviene repetir con el guion de la sección 4 del plan: las dos cremas (fondo gris mal recortado), Revitalizador (queda una hoja), Cannabidiol 1000 mg y todas las microdosis rojas (luz dura y reflejo).
- Las láminas son SVG dibujados para Sumar, no descargados. Usar láminas de la Biodiversity Heritage Library queda pendiente de tu visto bueno.
- Frontend: Angular 22 con signals, salida estática para Cloudflare Pages; inicio, catálogo y las 28 fichas se prerenderizan contra la API al compilar. Fuentes autoalojadas (Fraunces, Inter Tight, Geist Mono).
- Sin desborde horizontal a 360 px en las tres páginas (medido con Playwright sobre Edge).

## Notas de S1

- Backend reescrito sobre la misma arquitectura hexagonal: mapeo imperativo de SQLAlchemy, unidad de trabajo con transacciones, dinero en centavos, Alembic.
- Seguridad: bcrypt (antes SHA-256 sin sal), `JWT_SECRET` obligatorio de 32+ caracteres, rol revisado en la base en cada ruta de administración, límite de 5 intentos de inicio de sesión por 15 minutos, CORS solo a los orígenes de `CORS_ORIGENES`, encabezados de seguridad, `/docs` apagado en producción.
- Pagos: totales recalculados en el servidor, stock apartado 15 minutos con barrido cada minuto, captura idempotente, verificación de monto y moneda, webhooks con firma y sin duplicados.
- Correos: pago confirmado (sirve de recibo) y pedido enviado con guía; aviso a la tienda por cada pago, reembolso o pago sin stock.
- 30 pruebas de pytest en verde.
- El chat por WebSocket no se monta hasta S9.

## Notas de S0

- Originales sin tocar: `~\sumar-herbal-backend-py`, `~\sumar-herbal-p4` y `Downloads\P3_BlueGreen_Sumar`.
- No se copiaron `venv`, `.env`, la base SQLite, el zip ni `__pycache__`.
- Las 30 fotos originales (29 de producto y el logo) están en `fotos/originales/`.
- S0 no tiene interfaz, así que no hay capturas a 360 y 1440 px.
