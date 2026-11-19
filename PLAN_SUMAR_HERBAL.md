# Sumar Herbal 2.0: plan para rehacerlo y lanzarlo

Plan de Arthemis, 2026-11-18. Actualizado con las decisiones de André:
- **El diseño cambia por completo**; solo se conservan **los colores y los productos**.
- **La marca es de su mamá** (Susana Pérez Marín), así que no hay que pedir permisos de marca, fotos ni textos.
- **Debe quedar listo para producción y desplegarse lo antes posible.**
- **Pagos: Google Pay y PayPal** (sale MercadoPago).

---

## 0. Punto de partida

| Pieza | Dónde | Qué se hace |
|---|---|---|
| Backend FastAPI con arquitectura hexagonal | `~\sumar-herbal-backend-py` (la más reciente, 14/06); repositorio `Andre-BHP/sumar-herbal-backend` | **Se conserva y se endurece.** Tiene productos, usuarios con JWT y refresh, órdenes con estados, chat en tiempo real (WebSocket) con respuestas automáticas, configuración de administrador y SQLite |
| Frontend HTML, CSS y JS | `~\sumar-herbal-p4\frontend` | **Se rehace desde cero.** Solo se toman los colores (`style.css`), los productos y las fotos |
| Blue/Green | `Downloads\P3_BlueGreen_Sumar\project` | Referencia para un despliegue sin caídas, si se quiere después |
| Datos del negocio | Pie del sitio actual | Sumar Herbal, Zapopan; WhatsApp 33 1616 0675; `sumar.natural@gmail.com`; Instagram @SUMAR.HERBAL; unos **49 productos** (el catálogo dice 49 y muestra 28) |

**No tocar las carpetas originales:** todo se copia al repositorio nuevo.

### Bugs y riesgos del sitio actual (que el nuevo no debe repetir)
1. El carrito se abre solo al cargar.
2. "UNDEFINED" en lugar de la categoría.
3. Dos secciones enormes vacías en el inicio.
4. 4 productos sin foto.
5. `API_URL` fijo a `127.0.0.1`.
6. **El pago se arma en el navegador con los precios del carrito:** alguien puede pagar menos.
7. El envío ($120) está escrito en el frontend.
8. No hay confirmación del pago desde el servidor.

**Recomendación (no bloquea el lanzamiento):** algunos textos de producto prometen curar ("anticancerígeno", "antidiabético", "antibiótico 100 % natural", "elimina 33 tipos de parásitos").
- En México, la publicidad de suplementos alimenticios **no puede atribuirles curar ni prevenir enfermedades** y lleva la leyenda "Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa" (COFEPRIS).
- Para proteger el negocio de tu mamá de una multa o de un bloqueo de PayPal (PayPal también restringe vender productos con promesas médicas), conviene **reescribir las descripciones como apoyo al bienestar** y poner la leyenda en el pie y en cada producto.
- Los nombres de los productos se quedan como están en la etiqueta.

---

## 1. Diseño nuevo (conserva solo los colores)

### Paleta (la actual, tomada de `style.css`, reorganizada con jerarquía)

| Token | Valor | Uso |
|---|---|---|
| `--lav` | `#7B5FC0` | **Acento principal:** botón principal, carrito y activo. Solo ahí (dis-043, dis-051) |
| `--lav-dark` | `#5A40A0` | Botón al pasar el cursor; texto de enlace sobre claro (validar AA) |
| `--lav-light` / `--lav-pale` | `#EDE8FB` / `#F0EBFF` | Fondos de sección alternos y de tarjeta |
| `--cream` | `#FAF7FF` | Fondo base |
| `--dark` | `#1A1428` | Texto principal y pie |
| `--teal` | `#2BBCBE` | **Solo** línea Aromaterapia y CBD, y detalles de ilustración |
| `--green` | `#8CC63F` | **Solo** línea Microdosis y "en existencia" |
| `--lime` | `#D4E04A` | **Solo** en ilustraciones y en la flor del logo |

Regla: el morado es la voz de la marca. Turquesa, verde y lima son **colores de categoría y de ilustración**, nunca botones, para que no compitan (dis-006 y dis-043). Revisar contraste AA de cada combinación.

### Dirección: "Jardín botánico en lavanda"

Un sitio **luminoso, editorial y botánico**: mucho espacio, frascos recortados y limpios que flotan sobre fondos lila suaves, láminas de plantas en trazo fino morado y tipografía con carácter. Debe sentirse como una marca de bienestar cuidada, no como plantilla ni como farmacia.

| Decisión | Valor | Carta |
|---|---|---|
| **Material** | Papel lila pálido con grano muy sutil y láminas botánicas en tinta morada | dis-009 |
| **Tipografía** | Display serif editorial (**Fraunces** o **Gloock**) solo en títulos, con **una palabra en cursiva y en morado** por título ("Suma *salud* a tu vida"). Texto en **Inter Tight** o **Geist** y mono para precios y gramajes. Validar con `better-typography` | dis-022, dis-066 y dis-090 |
| **Producto** | **Todos los frascos recortados sin fondo**, con la misma altura, ángulo, sombra y tono, sobre su color de categoría muy pálido. Detrás, la lámina de su planta | dis-008 y dis-002 |
| **Ilustración** | Láminas botánicas de **dominio público** (Biodiversity Heritage Library y Wikimedia Commons) convertidas a trazo de un color morado, con crédito | dis-097 (estático) |
| **Movimiento** | Un momento firma por página y transiciones cortas, como en Take-chan | dis-023, dis-036 y dis-058 |

**Momentos firma:**
1. **Inicio:** el titular **florece**: de las letras de *salud* crecen tallos y hojas (SVG con trazo y GSAP), inspirado en dis-084 y hecho a mano.
2. **Producto:** la lámina de la planta **se dibuja** detrás del frasco y los ingredientes aparecen como **etiquetas flotantes** alrededor (dis-002).
3. **Carrito:** el frasco **vuela a la bolsa** y la bolsa rebota (dis-071).

---

## 2. Páginas

**Primero lo del lanzamiento** (fases S0 a S7), luego lo que suma (S8 en adelante).

| Página | Contenido y cartas | Fase |
|---|---|---|
| **Inicio** | Héroe Split: el titular se parte alrededor de un frasco (dis-054 y dis-102); 3 líneas de producto en bento (Microdosis, Tinturas y CBD, Aromaterapia y cuidado personal) (dis-040); los **más vendidos reales** (de las órdenes); cómo comprar en 3 pasos; testimonios reales si tu mamá los tiene; y pie que demuestra que es real (dis-052) | Lanzamiento |
| **Catálogo** | Filtros por línea, por **objetivo de bienestar** y por precio; búsqueda tolerante a errores; interruptor cuadrícula o lista (dis-027); vista rápida que se expande (dis-034); esqueletos de carga (dis-025) | Lanzamiento |
| **Producto** (una página por producto, prerenderizada para Google) | Frasco con lámina e ingredientes flotantes; presentación, contenido, modo de uso de la etiqueta e ingredientes; leyenda; precio, stock y "Agregar"; "Combina bien con"; botón "Pregunta por WhatsApp"; JSON-LD `Product` con `Offer` | Lanzamiento |
| **Carrito y pago** | Cajón lateral **cerrado por defecto** y checkout en 3 pasos (datos, envío y pago), con **Google Pay y PayPal** (sección 3). Compra como invitado permitida | Lanzamiento |
| **Cuenta** | Registro, inicio de sesión y mis pedidos con seguimiento (pendiente, pagada, enviada y entregada) | Lanzamiento |
| **Administración** | Productos (la foto se recorta sola), inventario, órdenes con cambio de estado y número de guía, y reporte de ventas | Lanzamiento |
| **Legales** | Aviso de privacidad, términos, envíos y devoluciones | Lanzamiento |
| **Nosotros y Dónde encontrarnos** | La historia de Sumar y de tu mamá, fotos reales, puntos de venta y mapa propio | Lanzamiento (texto corto) |
| **Arma tu kit** | La caja que se llena con 3 frascos y descuento de kit (dis-096) | Después |
| **Guía de bienestar** | 3 preguntas de bajo compromiso (dis-073) que llevan a una selección y a WhatsApp, con "no sustituye consulta médica" | Después |
| **Chat** | El WebSocket que ya existe, rediseñado | Después |
| **404** | Una maceta con una semilla que crece al tocarla (dis-046) | Después |

---

## 3. Pagos: Google Pay y PayPal

**Reglas** (las mismas que pide la docente en PW2):
- el secreto solo en el servidor;
- **los totales se recalculan en el backend** desde la base de datos, ignorando lo que mande el navegador;
- logs `[PayPal]` en consola;
- primero en sandbox.

**Flujo con PayPal (Orders v2, botones del JS SDK):**
1. `POST /api/pagos/orden`: el backend recalcula productos, cantidades, envío y total, aparta el stock 15 min y crea la orden en PayPal con `intent: CAPTURE`. Devuelve solo el `id`.
2. El cliente aprueba en el botón de PayPal.
3. `POST /api/pagos/orden/{id}/capturar`: el backend captura, **verifica que el monto capturado sea el esperado**, marca la orden pagada y descuenta el stock. Debe ser idempotente.
4. **Webhook** `PAYMENT.CAPTURE.COMPLETED` / `DENIED` / `REFUNDED`, verificado con la API de verificación de firma de PayPal, como respaldo si el navegador se cierra a medio pago.

**Google Pay. Primero verificar cuál de estas dos rutas está disponible para una cuenta de negocio en México**, porque la disponibilidad cambia por país:
- **A: Google Pay dentro de PayPal** (componente `googlepay` del JS SDK de PayPal, en *Advanced Checkout*). Si PayPal México lo permite, es lo ideal: **una sola cuenta, un solo backend y una sola conciliación**.
- **B: Google Pay con Stripe** (Stripe opera en México y acepta Google Pay, Apple Pay y tarjetas con *Payment Request Button* o *Payment Element*). Agrega una segunda cuenta y un segundo webhook, pero también da pago con tarjeta directa.

**Decisión:** la sesión SUMAR lo verifica en la documentación oficial al empezar S1 y elige A si existe; si no, B. En ambos casos, el botón de Google Pay solo aparece si el navegador y el dispositivo lo soportan, y PayPal siempre está.

**Envío:** reglas en la base de datos (costo fijo y envío gratis desde cierto monto), editables en la administración.

---

## 4. Fotos de producto

1. **Sin fotos nuevas:**
   - Recortar los 30 frascos con `rembg` (local y gratis) o con "remove background" del conector de Canva.
   - Con un script de `sharp`: centrar, igualar altura, misma sombra y mismo tono, y exportar AVIF y WebP en 3 tamaños.
   - Al ponerlas lado a lado, tienen que parecer del mismo estudio.
2. **Las 4 que faltan y repetir las peores:** guion de fotos para tu mamá o para ti.
   - Celular, luz de ventana indirecta y fondo blanco.
   - El frasco al centro, a la misma altura y a 15°.
   - Además, una foto de detalle de la etiqueta y una del producto en uso.
   - El script del paso 1 las uniforma.
3. **Láminas botánicas:** una por planta principal, de dominio público, convertidas a trazo morado, con crédito. La lista de plantas por producto la confirma tu mamá.
4. **El endpoint de imagen de la administración** recorta y optimiza solo, para que tu mamá suba fotos nuevas sin editar nada.

---

## 5. Stack y despliegue (CAMBIADO el 2026-11-18)

André autorizó cambiar todo el stack si con eso queda lo más perfecto posible. **Se cambia** a una sola aplicación TypeScript:

| Capa | Antes | **Ahora** | Por qué |
|---|---|---|---|
| Tienda y servidor | Angular SSG y FastAPI (dos proyectos y dos despliegues) | **Next.js** (App Router; la última versión estable, verificarla) con **Payload CMS 3** dentro de la misma app | Un solo código, un solo despliegue y un solo lenguaje. Páginas de producto renderizadas en el servidor con revalidación (precio y stock al día **y** buen SEO). Optimización de imágenes, metadatos y JSON-LD nativos. Rutas para webhooks |
| Administración | Pantallas hechas a mano (fase S6) | **El panel de Payload:** productos, existencias, fotos (se recortan y redimensionan solas), pedidos, clientes, cupones, envíos, roles y borradores | Tu mamá tiene desde el día uno un panel profesional para editar todo sin programador, y nos ahorramos una fase entera |
| Base de datos | PostgreSQL con Alembic | **PostgreSQL** con el adaptador de Payload (migraciones incluidas) | Igual de sólido, sin código de base de datos a mano |
| Comercio | Casos de uso en Python | **Plugin de ecommerce de Payload** (si cubre lo necesario; verificar su versión estable) o colecciones propias. Se reescriben en TypeScript las reglas que ya hizo S1: recalcular el total en el servidor, apartar stock 15 min, envío configurable, idempotencia y `venta_en_linea` | Las reglas ya probadas se conservan; solo cambia el lenguaje |
| Pagos | Stripe y PayPal en FastAPI | **Stripe** (Express Checkout Element: **Google Pay, Apple Pay, tarjeta**, y **OXXO** si se habilita, porque mucha gente en México paga en efectivo) y **PayPal Orders v2**, ambos con webhook verificado | Igual que la ADR 0001, más Apple Pay y OXXO gratis con el mismo componente |
| Correos | SMTP | **Resend** (con su capa gratuita) y plantillas con React Email | Correos bonitos y con entrega confiable |
| Búsqueda | No había | PostgreSQL de texto completo con `pg_trgm` (tolera errores: "gastrits" encuentra "gastritis") | Sin servicio extra |
| Diseño | CSS propio en Angular | **CSS propio con tokens** (CSS Modules o Tailwind v4 con los tokens de `DESIGN.md`; que lo decida la skill de diseño), **Motion** para microinteracciones y **GSAP con Lenis** para el scroll, solo en el cliente | Mejor ecosistema para los momentos firma |
| Componentes accesibles | Hechos a mano | **React Aria** o **Radix** (sin estilos, para no perder el diseño propio) en el cajón, los diálogos, los menús y los combobox | Accesibilidad de teclado y lector de pantalla resuelta |
| Pruebas | pytest | **Vitest** (reglas de comercio y pagos) y **Playwright** (comprar, pagar en sandbox, rastrear y administrar), más axe | Se portan los casos de prueba de S1 |
| Errores | No había | **Sentry** (capa gratuita) | Enterarse de un fallo en producción antes que la clienta |
| Hospedaje | Cloudflare Pages y Railway | **Railway:** la app Next.js con Payload y PostgreSQL en el mismo proyecto (unos 5 a 20 USD al mes). Fotos en **Cloudflare R2** (adaptador S3 de Payload; casi gratis) | Vercel Hobby no permite uso comercial y Pro cuesta 20 USD; Railway mantiene todo junto |
| Dominio y HTTPS | — | Dominio a nombre de tu mamá, con HTTPS automático, `www` y raíz registrados en *Payment method domains* de Stripe para Google Pay y Apple Pay | Lo pide Stripe |

**Qué se conserva de lo hecho:**
- `datos/productos.csv`;
- las fotos uniformes de S2;
- la ADR 0001 (Google Pay con Stripe, riesgo del CBD y `venta_en_linea`);
- `DESIGN.md`;
- las reglas y los casos de prueba de S1, portados a TypeScript.

**Qué se retira:** `backend/` (FastAPI) y `frontend/` (Angular) pasan a `legado/`; no se borran hasta el lanzamiento. El chat por WebSocket se sustituye por **WhatsApp** (botón en cada producto y en el carrito), que es por donde tu mamá ya atiende.

**Lo demás sigue igual:**
- `.env` fuera del repositorio y `.env.example` con marcadores;
- respaldo diario de PostgreSQL (Railway);
- todo en sandbox antes de pasar a *live*.
- **Estadísticas:** GoatCounter sin cookies, con eventos de agregar al carrito, iniciar pago y pago aprobado.
- **QR (tu regla):** si se imprimen QR (etiquetas, volantes o tarjetas), **dis-094 encaja perfecto: el QR como ramo de flores y hierbas en la paleta lavanda**, escaneable. En el sitio, el QR que se arma con animación (dis-081 adaptado). Con pruebas de escaneo.

---

## 6. Skills y herramientas

| Para qué | Qué |
|---|---|
| Dirección y crítica | `impeccable` (shape, build, critique y polish), `design-taste-frontend` (revisión final en navegador) y `frontend-design` |
| Tipografía | `better-typography` |
| Movimiento | `emil-design-eng` y `gsap-scrolltrigger` |
| Auditoría | `refactoring-ui`, `web-design-guidelines`, axe y Lighthouse (95 o más) |
| SEO | `seo-local` (Zapopan) y JSON-LD `Product`, `Organization` y `LocalBusiness` |
| Fotos | `rembg` y `sharp`, Canva (quitar fondo) y Unsplash (ambiente, rotulado) |
| Láminas | Biodiversity Heritage Library y Wikimedia Commons (dominio público) |
| Extras con costo | OpenArt o Canva para generar ilustraciones, **solo con el visto bueno de André** |
| Skills nuevas | `find-skills` con "ecommerce", "checkout", "paypal" y "product page"; solo de más de 1,000 instalaciones y fuente confiable, **y con el visto bueno de André** para instalar |

---

## 7. Fases (lanzamiento primero)

Cada fase con push, `PROGRESO.md`, capturas y GIF.

| Fase | Qué | Lanza |
|---|---|---|
| **S0** | Repositorio nuevo `Andre-BHP/sumar-herbal` (monorepo `backend/` y `frontend/`), copiando el backend y las fotos sin tocar los originales. **Inventario de los 49 productos en CSV** (nombre, línea, precio, presentación, ingredientes, modo de uso y foto) para que tu mamá lo revise | ✓ |
| **S1** | Backend: PostgreSQL, seguridad, pagos (verificar Google Pay con PayPal o con Stripe, PayPal Orders v2 con captura y webhook en sandbox), stock apartado, envío configurable, correos y pruebas | ✓ |
| **S2** | Fotos uniformes y láminas | ✓ |
| **S3** | `DESIGN.md` con la paleta reorganizada y el wireframe gris de inicio, catálogo, producto y checkout (dis-064 y dis-019) | ✓ |
| **S4** | Inicio, catálogo y producto | ✓ |
| **S5** | Carrito, checkout con Google Pay y PayPal de punta a punta en sandbox, y cuenta con mis pedidos | ✓ |
| **S6** | Administración, legales, SEO, PWA, axe, Lighthouse y pruebas de recorrido (comprar, pagar, rastrear y administrar) | ✓ |
| **S7** | **Despliegue a producción:** Cloudflare Pages, Railway y dominio; pasar PayPal a modo *live* con las credenciales reales **puestas por André en el panel de Railway** (nunca en el código ni en el chat); compra real de prueba de bajo monto y reembolso | **Lanzamiento** |
| **S8** | Momentos firma y pulido (titular que florece, lámina que se dibuja y frasco que vuela), critique y polish | Después |
| **S9** | Arma tu kit, guía de bienestar, chat rediseñado y 404 | Después |

---

## 8. Lo que necesita André (o su mamá)

1. **Revisar el CSV de los 49 productos** que deja S0: precios, presentaciones, ingredientes y cuáles se venden.
2. **Cuentas** (las crea André o su mamá; la sesión no crea cuentas ni maneja contraseñas):
   - PayPal Business (y Stripe si se elige la ruta B);
   - Railway;
   - Cloudflare;
   - el dominio;
   - un correo para los envíos SMTP.
3. **Envíos:** costo, envío gratis desde qué monto y con qué paquetería.
4. **Textos de salud:** si se reescriben como apoyo al bienestar, con la leyenda (recomendado, sección 0).
5. **Fotos:** las 4 que faltan y, si se puede, repetir las peores con el guion de la sección 4.
