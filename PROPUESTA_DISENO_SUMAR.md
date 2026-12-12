# Propuesta de diseño nuevo · Sumar Herbal

> BORRADOR PREMATURO, NO USAR: se hizo antes de que Uatu terminara los más de 80 reels de André. La propuesta válida saldrá de GAMBIT y Uatu cuando terminen.

Arthemis · 2026-12-10 · por aprobar por André antes de pasarla a SUMAR.

Se descarta por completo el diseño anterior. La propuesta sale de los temas de iroFactory (RemiH06, licencia MIT) y de cartas de la baraja.

## Concepto: «Botica del bosque»

La tienda se siente como una botica naturista dentro de un bosque con luz de mañana:
- papel crema y tinta café oscuro;
- verdes de hoja;
- el ámbar de las tinturas;
- un acento lavanda que conserva la memoria de la marca.

Cada producto se presenta como un frasco con su etiqueta de boticario.

**Base visual: tema `bookworm` de iroFactory.** Es un bosque con luz entre las hojas (komorebi), textura de madera y hojas que caen. Se toma su ambiente, la paleta y la tipografía serif, no sus pantallas de documentación.

**Pieza central: componente `frascos` de iroFactory** (`shared/components/rem/frascos.js`). Cada frasco se llena con un color de tinta que se mece un poco y queda quieto con «reducir movimiento». En Sumar, cada línea de producto es un frasco: Microdosis, Tinturas, CBD y Aromaterapia. El color del líquido es el de esa línea.

## Paleta

Los colores vienen de la marca y de los productos.

| Rol | Color | Uso |
|---|---|---|
| Papel (fondo) | `#E8E0D0` | fondo general |
| Tinta (texto) | `#1C160C` | texto; contraste aproximado de 15:1 sobre el papel |
| Bosque (primario) | `#385030` | encabezados, barra, pie de página; contraste aproximado de 7:1 sobre el papel |
| Hoja (secundario) | `#6A8050` | etiquetas, iconos y bordes |
| Ámbar tintura | `#C89040` | botón «Agregar a la bolsa», con texto en tinta (contraste aproximado de 6:1) |
| Lavanda marca | `#7B5FC0` | acento, solo en elementos grandes |
| Lavanda texto | `#5E44A0` | enlaces y texto lavanda pequeño, para pasar AA |

**Modo oscuro**, tomado de bookworm en su modo noche:
- fondo `#0C100A`;
- texto `#D8E0C8`;
- ámbar `#A87830`;
- lavanda aclarada `#A890E0`.

**Contraste:** SUMAR debe medir cada pareja con un verificador. Los textos deben pasar WCAG AA (4.5:1) y los elementos grandes, 3:1.

## Tipografía

- **Títulos:** Libre Baskerville, de bookworm, en peso alto. Una sola palabra en cursiva y lavanda por título (carta dis-022), por ejemplo «Suma *salud* a tu vida».
- **Texto:** Josefin Sans o la sans del sistema, ligera y legible.
- **Datos del producto:** microetiquetas monoespaciadas con datos reales, como ml, gotas por toma, ingredientes y lote (carta dis-039), al estilo de una etiqueta de boticario.

## Cartas de la baraja que se usan

| Carta | Dónde |
|---|---|
| dis-050 Metáfora visual del negocio | Los frascos como catálogo y como selector de línea. |
| dis-054 Héroe con un solo mensaje, sin carrusel | Inicio: un mensaje, un frasco grande y un botón. |
| dis-051 Un solo botón sólido por pantalla | El ámbar solo para la acción principal. |
| dis-008 Foto macro del material del producto | Fotos cercanas de gotero, hierbas y flor de lavanda. |
| dis-039 Microetiquetas monoespaciadas | La ficha del producto como etiqueta de boticario. |
| dis-073 Opción de bajo compromiso antes de comprar | Kit de prueba o tamaño pequeño, si la tienda lo tiene. |
| dis-096 Armar la caja: el pedido como objeto que se llena | La bolsa como «botiquín» que se va llenando. |
| dis-071 Producto que vuela al carrito | El frasco viaja a la bolsa al agregarlo. |
| dis-052 Pie que demuestra que el negocio es real | Zapopan, horario, WhatsApp, formas de pago y aviso legal. |
| dis-025 Estados de carga diseñados | Un frasco que se llena mientras carga. |

## Movimiento

- Hojas que caen y luz komorebi muy sutiles en el inicio y en Nosotros. No van en el catálogo ni en el pago.
- La tinta de los frascos se mece. Sin movimiento cuando el usuario elige «reducir movimiento».
- Nada de animaciones en el pago, solo estados claros.

## Reglas que no cambian

- No prometer curas ni efectos médicos en los textos (COFEPRIS y políticas de PayPal y Stripe).
- Accesibilidad AA: foco visible, textos alternativos y navegación con teclado.
- El README del repo agrega en «Herramientas y créditos» lo siguiente: iroFactory de RemLam (@RemiH06), con licencia MIT, temas `bookworm` y componente `frascos`, y la baraja de diseño de Uatu y GAMBIT.

## Para SUMAR, cuando André apruebe

1. Copiar los tokens de color y de tipografía a `web/` como variables CSS. Agregar el modo oscuro.
2. Adaptar `frascos` a un componente de la tienda, con su crédito MIT.
3. Rediseñar las pantallas en este orden: inicio, catálogo, ficha, bolsa, pago, confirmación y rastreo, cuenta, Nosotros, legales y 404.
4. Medir el contraste y Lighthouse (accesibilidad de 95 o más).
5. Volver a correr los recorridos completos.
