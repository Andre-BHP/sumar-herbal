# Vuelta del 30 de diciembre: tres caminos

Láminas fijas para que André escoja. Nada de esto toca la tienda ni el panel publicados.

## Las cinco cosas peores de hoy, de peor a menor

1. **La portada no se compone.** El patio sale cortado a la izquierda a 1280 y 1440 y queda vacío abajo. En celular, mientras carga, enseña medio patio y media pantalla lisa.
2. **El producto casi no se ve en la entrada.** Los frascos miden unos 20 px de alto; se vende algo que no se alcanza a leer.
3. **Muros y pisos lisos.** Rojo sobre rojo sobre rojo: sin aplanado, sin luz que entre, sin vida. Cada patio es de un solo tono.
4. **Todo es cápsula o tarjeta de vidrio.** Menú, filtros, botones, ficha y resumen comparten la misma forma; ficha, bolsa y pago dejan el patio y se vuelven una tienda cualquiera.
5. **El panel es el de cualquier sistema.** Barra lateral, tarjeta y lista; cambia de permisos según la cuenta, pero no de acomodo.

## Ocho referencias, fuera de herbolaria

| Referencia | Qué se toma |
|---|---|
| [Casa Gilardi, Luis Barragán](https://barragan-foundation.org/works/list/gilardi-house) | El color no está pintado: lo hace la luz al rebotar de un muro a otro |
| [Pieter de Hooch, patio en Delft](https://www.nationalgallery.org.uk/paintings/NG835) | Una puerta deja ver otro lugar y da ganas de pasar |
| [Cortes de Stephen Biesty y Richard Scarry](https://kottke.org/15/01/stephen-biestys-incredible-cross-sections) | Una casa abierta se entiende de un vistazo y se puede mirar mucho rato |
| [Matisse, los recortes](https://www.moma.org/interactives/exhibitions/2014/matisse/the-cut-outs.html) | Hojas enormes de color plano llenan un muro sin marco ni retícula |
| [Tenangos de Hidalgo](https://en.wikipedia.org/wiki/Tenango_embroidery) | Plantas y animales de la zona llenan todo el lienzo. Solo la idea de llenar; no se copian sus figuras |
| [Monument Valley](https://www.pocketgamer.biz/stairway-to-heaven-the-making-of-monument-valley/) | Cada pantalla sirve, se construye y se ve bien como cartel a la vez |
| [Metro de México, Lance Wyman](https://www.hermanmiller.com/stories/why-magazine/talking-pictures/) | Un color y un dibujo por lugar: se llega sin leer |
| [Pantallas de cocina, Toast](https://doc.toasttab.com/doc/platformguide/platformKDSOverview.html) | Cada puesto ve lo suyo: quien prepara no ve lo mismo que quien entrega |

## Por qué se rehizo

La primera ronda (cinco puertas, la casa abierta, libro de papel) tenía monitos, casa de caja, formas lisas y colores de fábrica. André pidió dibujo adulto y profesional, que no parezca hecho con IA. Se tiró y se empezó con tres bases nuevas. Orden seguido: fotos reales de producto, interfaz en blanco y negro con contenido real, y al final la imagen. La primera ronda queda en el commit `bf615b2`.

## Los tres caminos

| | 1. Capas de cal | 2. Impresión de sol | 3. La mesa de trabajo |
|---|---|---|---|
| De dónde sale | El raspado que hace un restaurador para ver las pinturas viejas de un muro | El fotograma: una planta sobre papel con pigmento, puesta al sol | La mesa donde se prepara, vista desde arriba |
| Material | Aplanado, cal, cantera | Papel de algodón y pigmento a brocha | Tablas despintadas, papel, hilo, hierba seca |
| Producto | De pie en la repisa | Junto a la huella que dejó al sol | Acostado, con su etiqueta de precio |
| Luz | Sol rasante de tarde, sombra de palma | Lo claro es donde la planta tapó la luz | Ventana nublada |
| Letra | Archivo, condensada y normal | Alegreya y Alegreya Sans | Young Serif y Atkinson |
| Botón | Una mano de pintura | Una pasada de pigmento | Etiqueta de estraza con ojillo |
| Lo raro a propósito | El título parte palabras | El tono dice cuánto lleva esperando un pedido | Nada queda derecho |

Rojo, microdosis; verde azul, tinturas; rosa, cuidado; ocre, CBD; morado, aromaterapia. Son los mismos cinco, como pigmento y no como color de pantalla.

## Paneles

Cuatro cuentas que ya existen. Administración ve la semana; Ventas, personas; Almacén, un pedido; Cliente, su paquete. **Sería nuevo:** que Almacén toque cada frasco al meterlo; hoy solo se marca el pedido completo. Los nombres, ventas y pedidos son inventados.

## Cierre

Hojas en `capturas/`: `mano_dic30_1.png`, `_2`, `_3`, `_actual` y `_paneles`. Láminas en `v2/`: interfaz en `n1.html`, `n2.html`, `n3.html`; imagen en `c1.py`, `c2.py`, `c3.py`. Se arman con `python v2/cN_pinta.py`, `bash saca.sh N` y `hojas.html`.

Hecho con numpy, PIL y Edge, que ya estaban. Nada descargado ni generado con IA de imagen.

**Recomiendo 2. Impresión de sol.** La técnica existe, es de plantas y sirve para todo: portada, ficha, botón y panel salen del mismo gesto. También es la más limpia para leer y comprar.

**Flojo**

- 1: la sombra cae sobre «CBD»; en celular los frascos quedan chicos.
- 2: los renglones de brocha se repiten; en la portada las letras tocan dos orillas.
- 3: es el más cargado; las hojas se ven dibujadas junto a la foto.
- En los tres, las plantas son dibujo por código, no plantas de verdad.
- Sin medir: contraste, tamaño de toques, axe y peso. Sin nota: no la pone quien lo hizo.

**Material que lo subiría de nivel** (no se descargó nada)

| Qué | Fuente | Licencia | Peso |
|---|---|---|---|
| Fotos propias desde arriba de lavanda, romero, menta y canela, con luz de ventana | El teléfono de André o de Susana | Propia | 3 a 5 MB cada una |
| Textura de tabla pintada y de aplanado viejo | [Poly Haven](https://polyhaven.com/textures) o [ambientCG](https://ambientcg.com) | CC0 | Por confirmar al escoger |
| Una impresión de sol real con un frasco y una rama | Papel de cianotipia, hecha en casa | Propia | Un escaneo |
