# Decisiones tomadas sin preguntar

Noche del 2026-12-21 al 22, con autorización de André para decidir diseño y estructura. Cada una dice por qué y cómo revertirla.

| Decisión | Por qué | Cómo revertir |
|---|---|---|
| El desenfoque del 3D se detiene cuando ya no aporta (`BLOQUE` y `VECINOS` en `web/scripts/patio.py`) | Misma cuenta con menos trabajo; las fotos salen iguales | Quitar el bloque «Más cuadros sin cambiar la imagen», punto 1, y correr `sh scripts/medir/escena.sh` |
| El vidrio refracta una copia a media resolución (solo escritorio) | El ámbar ya se ve borroso por detrás; cambia menos de 0.6 % de los pixeles | `transmissionResolutionScale = 1` en el punto 2 |
| Cada frasco se une por material y comparte medidas con los de su mismo envase | Menos llamadas de dibujo, misma imagen | Quitar el punto 3 |
| La resolución sube al quedar quieto 0.7 s, no 14 cuadros | Cada cambio rehace el lienzo y detiene la página entre un deslizamiento y otro | Quitar los tres `cambia` de `calma` |
| Los datos sin capturar (ingredientes, contenido) ya no aparecen como «Por confirmar»: el renglón no sale | André pidió no poner en la página que falta algo. Al capturarlos en el panel, el renglón aparece solo | `hechos` en `producto/[slug]/page.tsx`, `plantilla.ts` y `pintaFicha` en `Patio.tsx` |
| ESLint usa la configuración plana de Next | La anterior tronaba al cargar y no revisaba nada | `web/eslint.config.mjs` en git |
| En celular las sombras se dibujan en una tarea aparte y el 3D no manda otro cuadro hasta que la tarjeta de video termina el anterior | Con la tarjeta atrasada, cada cuadro detenía la página; ahora se pierde el cuadro y la página responde | Quitar los `cambia` de `valla`, `cede` y `aparte` en `web/scripts/patio.py` |
| Los nombres de los patios suben en el muro (celular) y se achican 13 % (escritorio) | En celular se leía «Microdos» y «Cuidado per...»; en escritorio «Aromaterapia» se cortaba en la orilla | `cambia` de `c.acomoda` en `patio.py`; volver a sacar las imágenes fijas con `scripts/quietas.mjs` |
| De noche los nombres del muro van en cal clara, no en negro | Negro sobre muro oscuro no se leía. CBD conserva su azul claro | `cambia` de `oscuro.pinturas` en `patio.py` |
| Los frascos de puntos de «Todos al sol» usan punto de 4 px con más contraste | Con punto de 7 px no se reconocía el producto | Bloque de `CELDA` en `patio.py` |
| 404 a dos columnas, con marca, foto y tema oscuro | Salía pegado a la orilla, con el botón estirado y sin barra | `NoEncontrado.tsx` y `global-not-found.tsx` |
| En celular, objetivo, precio y orden del catálogo se abren con un botón | Ocupaban la primera pantalla y los productos quedaban abajo | `.mas-filtros` en `Catalogo.tsx` y `globales.css` |
| La demostración vuelve a tener un pago de prueba, junto a «Pagar por WhatsApp», y dice que no cobra | Sin él no se podía ver el final de la compra ni el rastreo | Bloque `NEXT_PUBLIC_DEMO` en `Checkout.tsx` |
| En pantallas casi cuadradas se abre el lente de la cámara | En tableta acostada se cortaban el nombre del patio y los frascos | `cambia` de `cam.aspect < 1.5` en `patio.py` |
| Muros de cal mate, sin mapa de rugosidad | Dejaba manchas brillantes en bloques que parecían compresión | `cambia` de `roughness: 1` en `patio.py` |
| El desenfoque reparte sus muestras en el radio que hace falta | Salían puntitos blancos en letreros y tapas. Mismo costo por cuadro | `cambia` con `e=mix(.02` en `patio.py` |
| El catálogo llega pintado en el HTML | Esperaba a JavaScript: LCP de 3.8 s | `CatalogoVista` como respaldo en `catalogo/page.tsx` |
| En celular la vitrina del catálogo va sin grano | Es un filtro SVG caro de pintar y a ese tamaño no se nota. La ganancia en Lighthouse no es estable entre corridas | Final de `web/scripts/patio-extra.css` |
| «Destacados» abre con el producto que recibe en cada patio | Los primeros eran Hipertensión y Diabetes | `lugarInicial` en `Catalogo.tsx` |
| Al pie de la ficha van productos de las otras líneas («De los otros patios»), no «Combina bien con» | Sugerir otras fórmulas de padecimientos sonaba a consejo de salud | `relacionados` en `producto/[slug]/page.tsx` |
| Pie de noche en vino oscuro con letra clara | Se conserva el tono contrario que pidió André; era lo más claro de la página | `html.oscuro{--pie...}` en `patio-extra.css` |
| La demostración solo anuncia pago por WhatsApp; la tienda real, PayPal, tarjeta, Google Pay y Apple Pay | En la demostración no hay pasarelas | `PAGOS` en `web/src/tienda/ruta.ts` |
| El enlace «Panel de la tienda» pasa al último renglón del pie | Estaba entre los enlaces de compra | `Pie.tsx` |

No se tocó, aunque la calificación externa lo señaló: los colores contrarios de noche (los pidió André), los nombres de producto con padecimientos y «Ungüento Analgésico CBD» (los decide André).

Después de la tercera calificación externa (2026-12-22):

| Decisión | Por qué | Cómo revertir |
|---|---|---|
| Lo que está poco detrás del producto queda a foco; el fondo lejano sigue suave | Los rótulos de los muros se veían borrosos | Los dos `cambia` con `k*.62-.11` en `patio.py` |
| La luz de rebote de cada patio es casi neutra | Teñía de rosa las tapas y el desodorante blanco; André pidió que los productos se vean iguales | `cambia` de `lerp(BLANCO` y de `noche ? 4 : 11` en `patio.py` |
| La cámara de la portada se aleja 11 % | El disco salía cortado a la izquierda | `cambia` de `r: 36.6` en `patio.py` |
| En computadora, en reposo, el 3D se dibuja a resolución completa | Bajaba hasta 87 % aunque la cámara estuviera quieta | `cambia` de `1.7` en `patio.py` |
| La ficha completa muestra el contenido neto de la etiqueta cuando el panel no trae la presentación | La ficha rápida ya lo mostraba y la completa no | `netoDe` en `vestir.ts` |
| La cantidad va en blanco y «Agregar» en su propio renglón | Los dos eran amarillos y competían | `CompraProducto.module.css` |
| De noche, aro claro en los puntos de patio y en los botones | El azul se perdía sobre lo oscuro. Los colores contrarios no cambian | Final de `patio-extra.css` |
| Se quitó «lotes pequeños, con plantas seleccionadas» de Nosotros | Venía del sitio anterior y no hay fuente que lo respalde | `nosotros/page.tsx` |
| Portada de celular girada 15 grados | «Aromaterapia» quedaba de canto en su muro | `cambia` de `az: -0.36` en `patio.py` |
| De noche, la tarjeta de línea muestra los frascos reales en vez del punteado | El punteado casi no se leía sobre lo oscuro | `html.oscuro .frascos` en `patio-extra.css` |
| Barra más apretada hasta 540 px | El quinto punto de patio quedaba cortado | Bloque «Celular angosto» en `patio-extra.css` |

Fluidez, segunda vuelta (2026-12-22; causa y medidas en `CALIFICACION.md`):

| Decisión | Por qué | Cómo revertir |
|---|---|---|
| El patio 3D corre en un worker | Dibujarlo ocupaba el 45 % del hilo de la página al desplazar | `abrirPatio` en `puente.ts`: si el worker falla ya usa la escena en la página |
| El catálogo de la portada se arma por piezas y cada una se pinta al acercarse | Las 28 juntas detenían la página hasta un segundo | `armaPocoAPoco` en `Patio.tsx` y `.pieza` al final de `patio-extra.css` |
| Tocar un patio no pasa por el enrutador de Next | Repintaba toda la página por un `#`. «Atrás» sigue regresando al patio anterior | Clic en captura de `Patio.tsx` |
| Panel casi transparente durante 1.2 s, con la página en reposo | La tarjeta de video prepara sus programas antes del primer desplazamiento | `src/patio/calienta.js` (en Pages lo llama `demo-pages.mjs`) |
| Dos cuadros en cola en la tarjeta de video | Esperar a que se vaciara dejaba huecos. No baja la calidad | `cambia` de `vallas` en `patio.py` |

Pausas y caídas (2026-12-23; medidas en `CALIFICACION.md`):

| Decisión | Por qué | Cómo revertir |
|---|---|---|
| Con la persona desplazando, el armado del 3D manda un trabajo chico por cuadro y nunca se detiene | Detenerlo lo retrasaba hasta 12 a 16 s | `mueve` y `gpuLibre` en `web/src/patio/escena.js` |
| El 3D empieza solo al terminar de cargar la página, antes que React y sin esperar un toque. Con ahorro de datos sí espera | En celular nunca aparecía sin tocar y tardaba 9.5 s desplazando | `web/src/patio/adelanta.js`; quitar `abre3d` en `demo-pages.mjs` |
| Todos los frascos comparten un solo programa de la tarjeta de video y los reflejos vienen calculados (69 KB) | Preparar programas era la mitad de la espera. Se quitó un brillo irisado de 12 % del vidrio de celular que no se distingue | `mate` en `frascos.js`; `web/scripts/entorno.mjs` |
| El 3D se abre en la misma toma que la imagen fija, sin la cámara volando al entrar; en celular la imagen fija es vertical | Encargo: mismo encuadre, sin salto | `web/scripts/quietas.mjs … verticales` |
| En celular las etiquetas y los nombres se dibujan al doble o más de lo que miden en pantalla, no a cuatro veces | Menos memoria, se ve igual | `NITIDA`, `GRANDE` y `kR` en `escena.js` |
| Las plantas se siguen calculando en el teléfono | Guardadas pesarían unos 2 MB: tarda más bajarlas que calcularlas | `web/src/patio/plantas.js` |
| `src/patio/*.js` ya no se generan con `patio.py`: se editan ahí. Donde esta tabla dice «`cambia` … en `patio.py`», el valor vive ahora en `src/patio/escena.js` | El arranque se reescribió | `git show e08bb6f:web/scripts/patio.py` |
| El catálogo de la portada se arma 1 s después de arrancar, sin esperar al 3D | Coincidía con el último patio destapándose | `pronto` en `Patio.tsx` |
| Los letreros de los patios se acomodan poco después de arrancar, uno por rato libre | Hechos juntos detenían el arranque; dejados para el final cargaban el cuadro en que aparece cada patio | `mideUno` en `Patio.tsx` |
| Si el 3D ya abierto se cae, vuelve la imagen fija y se reintenta una sola vez | Antes quedaba un lienzo vacío encima de la imagen | `cae` en `Patio.tsx` |
| Sin tarjeta de video real no se abre el 3D | Dibujado por software va a uno o dos cuadros | `failIfMajorPerformanceCaveat` en `patio.py` |
| «Ver de cerca» sin 3D enseña la foto del producto | La imagen fija del patio enseña otro frasco | `.giro img` al final de `patio-extra.css` |

Celular ligero primero y panel propio (2026-12-25):

| Decisión | Por qué | Cómo revertir |
|---|---|---|
| En celular la tienda abre con imágenes quietas; el 3D solo entra si pasa una prueba corta y oculta, o si la persona toca «Ver en 3D» | André: en su teléfono seguía lento. La prueba mide el equipo; no se decide por marca ni modelo | `web/src/patio/modo.js` |
| En celular las paredes del catálogo son de un tono con su luz, sin textura | Las cinco capas de cada pared bajaban el recorrido a 3 cuadros por segundo sin tarjeta de video | Bloque de celular en `patio-extra.css` y `patio.css` |
| La tinta del cambio de tema se dibuja al acercarse al botón | Dibujarla al abrir detenía el primer recorrido hasta 0.9 s | `prepara` en `web/src/patio/tema.js` |
| **El panel se rehace en `/panel`**, con la API local, los permisos y las reglas de Payload. `/admin` queda como «Ajustes avanzados» solo para administración. Cambia lo que recomendaba `MANO_PANEL_ADMIN.md` | André lo pidió: que sea simple, rápido y con mejor diseño. Payload manda su editor completo aunque solo se quiera marcar un envío | Las rutas viven en `web/src/app/(panel)` y `web/src/panel`; se quitan sin tocar lo demás |
| Un cambio de estado espera 8 s con «Deshacer» antes de guardarse; cancelar y reembolsar no esperan, pero piden confirmación con folio y monto | Preparar, enviar y entregar mandan correo al cliente: deshacer después ya no lo regresa | `ESPERA` en `web/src/panel/cliente/Vivo.tsx` |
| Las acciones del panel son rutas `/api/panel`, no Server Actions | La demostración de Pages cambia un solo archivo (`src/panel/api.ts`) | `web/src/panel/http.ts` |
| El panel no agrega bibliotecas: la gráfica, los íconos y los diálogos son HTML, SVG y CSS | Menos peso y el mismo dibujo que la tienda | No aplica |
| La etiqueta de envío tiene su hoja (`/panel/etiquetas`), que imprime varias; la dirección anterior lleva ahí | Imprimir de a una por pedido hacía perder tiempo | `web/src/app/(panel)/panel/etiquetas` |

Primera visita y `npm run tienda` (2026-12-26):

| Decisión | Por qué | Cómo revertir |
|---|---|---|
| En celular, lo que está bajo la portada se pinta en 20 pasos al abrir | Pintarlo de golpe detenía el primer desplazamiento casi medio segundo | `POR_PASOS` en `web/src/app/(frontend)/page.tsx` y las reglas `html.pN` al final de `patio.css` |
| `npm run tienda` usa la compilación de producción, no `next dev` | `next dev` compila cada pantalla al abrirla; `/admin` tardaba 17.8 s la primera vez | `web/scripts/tienda.mjs`; `npm run dev` sigue igual |
| Con `npm run tienda` la base vive en su propia consola oculta y se apaga sola cuando la tienda desaparece | Al cerrar la ventana se apagaban las dos a la vez y un proceso se quedaba con el puerto | `PG_CON_TIENDA` en `web/scripts/pg-local.mjs` y `tienda.mjs` |
| `/panel/` en Pages es el panel de verdad con datos inventados, en lugar de capturas (André, 2026-12-26) | Se puede probar sin cuenta; no guarda ni manda nada | `web/scripts/demo-pages.mjs` y `web/src/demo/panel` |
| `Critical-CH`, que Payload pone en todas las páginas, solo sale en `/admin` | Hacía pedir dos veces cada página en la primera visita | Final de `web/next.config.ts` |
| Conexión lenta es menos de 1.4 Mb/s, antes 1.5 | Un navegador recién abierto supone de 1.45 a 1.75; con 1.45 se quedaba sin 3D por azar (3 de 16 visitas; ahora 0 de 24) | `web/src/patio/modo.js` |
