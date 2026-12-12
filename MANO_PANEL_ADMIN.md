# Mano del panel de administración · Sumar Herbal

Gambit, 2026-12-11. Busqué en las 201 cartas de Uatu, las 44 de iroFactory (`iro-`) y en lo que ya tiene Gambit (motor, demo, docs). Esto es una propuesta: no toqué código de `web/`.

Las cartas se leen con `python motor/gambit.py ver <id>` en la carpeta de Gambit. Muchas traen el «cómo» en Angular; aquí va la traducción a React y Payload.

## 0. Punto de partida: el panel ya existe

La tienda usa Payload 3.94 (`web/src/payload.config.ts`). Su panel en `/admin` ya da:

- listas con columnas, orden, filtros, paginación y edición masiva;
- formularios, subida de fotos con recorte;
- modo claro, oscuro y automático (`admin.theme`, por defecto `'all'`);
- idioma español.

**Recomendación:** no rehacer el panel. Extenderlo en cuatro puntos:

1. Un **tablero propio** como inicio (`admin.components.views.dashboard`).
2. **Celdas propias** para estados, dinero y existencias (`admin.components.Cell` en cada campo).
3. **Colecciones nuevas:** `cupones`, `bitacora` y, si se decide, un rol `operador`.
4. **Tema** en `src/app/(payload)/custom.scss`, que hoy está vacío, con los tokens de la tienda (sección 3).

Así la mamá de André tiene un panel estable desde el día uno, y SUMAR solo escribe lo que Payload no trae.

Nombres de la API vistos en `node_modules/payload/dist/config/types.d.ts` (3.94):
- `views.dashboard`, `beforeDashboard`, `afterDashboard`, `beforeNavLinks` y `graphics`;
- `admin.dashboard` (widgets, marcado como `@experimental`).

Confirmar en la documentación de la versión que se instale: `[POR VERIFICAR]`.

---

## 1. Estructura de pantallas

```
Panel
├─ Inicio (tablero propio)
├─ Ventas ─── Pedidos · Pagos · Cupones · Envíos (global)
├─ Catálogo ─ Productos · Inventario (vista filtrada de Productos) · Medios
├─ Clientes ─ Clientes (Usuarios con rol cliente)
└─ Sistema ── Usuarios y roles · Bitácora · Exportar a Excel
```

Los grupos se ordenan con `admin.group` en cada colección (hoy todo está en «Tienda»).
- Pedidos va primero porque es lo que se atiende a diario.
- La navegación lateral es la de Payload. No se cambia por otra (`dis-091`, consistencia).

### 1.1 Inicio (tablero)

Pregunta que contesta: **«¿qué tengo que atender hoy?»**, y después «¿cómo van las ventas?».

| Bloque | Contenido | Cartas |
|---|---|---|
| Tarjeta protagonista (2x2 en escritorio) | Pedidos por atender: pagados sin enviar, con botón a la lista ya filtrada | `dis-040`, `dis-090`, `dis-051` |
| Indicadores | Ventas de hoy, de 7 días y del mes, ticket promedio y pedidos del mes. Cada uno con su comparación contra el periodo anterior en palabras («+12 % contra noviembre»), no solo con flecha de color | `dis-039`, `iro-005` |
| Existencias bajas | Tabla corta: producto, línea y existencias, con enlace a editar | `dis-027` |
| Gráfica de ventas | Barras por día de los últimos 30 días, con su tabla equivalente | hueco (sección 6) |
| Más vendidos | Lista de 5 con unidades y monto | `dis-039` |
| Últimos movimientos | Las 5 últimas entradas de la bitácora | `iro-024` |

Reglas:
- **Un solo botón sólido** en la pantalla: «Atender pedidos» (`dis-051`). Los demás van en contorno.
- **El morado solo marca la acción principal** (`dis-006`, `dis-043`), igual que en la tienda.
- **Bento con jerarquía, no tarjetas idénticas** (`dis-040`, la señal de panel hecho con IA).
- **Primero en bloques grises** (`dis-064`) y con la especificación escrita antes de diseñar (`dis-019`).
- **Cifras sin animación de conteo.** El panel se abre todos los días y el conteo retrasa la lectura. `dis-069` e `iro-025` sirven en la tienda, no aquí.
- **Carga:** esqueletos con la misma forma de cada tarjeta, sin retrasos falsos (`dis-025`).
- **Error al cargar** una tarjeta: mensaje en la tarjeta y botón «Reintentar». El resto del tablero sigue funcionando.

### 1.2 Pedidos

**Lista:**
- Columnas: folio (mono), fecha, cliente, total (mono, alineado a la derecha), estado y paquetería.
- Filtros guardados como enlaces: «Por enviar», «Pendientes de pago», «Cancelados».

**Celda de estado:** punto de color más palabra, nunca solo color (`iro-005`, `iro-024`).

| Estado | Etiqueta | Rol de color |
|---|---|---|
| `pendiente` | Pendiente de pago | aviso |
| `pagada` | Pagado, por enviar | info |
| `enviada` | Enviado | info |
| `entregada` | Entregado | ok |
| `cancelada` | Cancelado | neutro |

**Detalle:**
- Cronología del pedido: creado, pagado, enviado y entregado, con hora y quién lo hizo, tomada de `pagadoEn`, `enviadoEn` y la bitácora (`iro-024`).
- Productos con precio unitario en mono y la dirección de envío.

**Acción «Marcar como enviado»:**
- Deshabilitada hasta tener paquetería y número de guía, y **el botón dice qué falta**: «Falta el número de guía» (`dis-140`).
- Al confirmar, aviso corto con la palabra «Enviado» y sin animación larga (`dis-059`: no frenar lo repetitivo).

**Cancelar** pide confirmación con el folio y el monto, y queda en la bitácora.

### 1.3 Productos e Inventario

**Productos:**
- Lista con miniatura 4:5, nombre, línea (chip con punto de color, igual que en la tienda), precio y existencias en mono, y «Visible en la tienda».
- Interruptor **lista / cuadrícula** (`dis-027`): cuadrícula para revisar fotos, lista para comparar precios y existencias. Se recuerda la elección. No más de dos modos.
- Vista previa de la ficha con `livePreview` de Payload, para ver cómo queda en la tienda antes de publicar (`dis-074`).
- Fotos: la subida de Payload ya recorta. Si se hace propia, un solo elemento con cuatro estados (esperar, recibir, progreso real, listo) y el error escrito (`dis-115`).

**Inventario:**
- La misma colección, filtrada por existencias ≤ umbral (sugerido 5; lo decide André) y ordenada de menos a más.
- Edición rápida del número en la fila con un campo numérico. Un dial (`dis-150`) no sirve para cantidades exactas.

### 1.4 Clientes

- Usuarios con `rol = cliente`: nombre, correo, número de pedidos, total comprado (mono) y último pedido.
- Detalle con sus pedidos.
- Datos personales visibles solo para el rol administración.
- Sin exportar teléfonos ni direcciones si no hace falta (`des-003`).

### 1.5 Cupones (colección nueva)

- Campos: código, tipo (porcentaje o monto), valor, mínimo de compra, vigencia, usos máximos, usos por cliente y activo.
- La validación vive en `src/comercio/reglas.ts`, en el servidor:
  - recalcular el total en el backend;
  - impedir canjearlo 100 veces;
  - impedir que el total quede negativo (`des-002`, pruebas 4, 5 y 7).
- Lista con «usos / máximo» en mono y estado («Vigente», «Vencido», «Agotado») con palabra.

### 1.6 Envíos

El global `envio` ya existe (costo fijo, gratis desde y paquetería habitual). Agregar:
- un texto de ayuda en cada campo con un ejemplo;
- una vista previa: «Un pedido de $450 paga $120 de envío».

### 1.7 Usuarios y roles

Hoy hay dos roles: `admin` y `cliente`.

**Propuesta, a decidir por André:** sumar `operador`, que ve y atiende pedidos y envíos pero no cambia precios, cupones ni roles.

- El acceso se revisa en el servidor, en `src/payload/acceso.ts`, colección por colección (`des-002`, prueba 1: `/admin` en la URL).
- Tabla de permisos por rol en la documentación del panel, para que se entienda qué puede cada quien. Es un hueco en la baraja (sección 6).

### 1.8 Bitácora (colección nueva)

- Hooks `afterChange` y `afterDelete` en pedidos, productos, cupones, usuarios y envío.
- Cada entrada guarda: fecha, usuario, colección, registro, acción y campos cambiados (antes → después).
- Solo lectura para todos y sin borrar desde el panel.
- Payload también guarda versiones por documento si se activa `versions`. Sirven para deshacer un cambio de producto, pero no reemplazan la bitácora general.
- Lista con filtros por usuario, colección y fecha. La hora y el folio van en mono (`dis-039`).

### 1.9 Exportar a Excel

- Una pantalla con tres botones: Pedidos, Productos e inventario, Clientes.
- Cada exportación tiene filtros de fecha y estado.
- La genera una ruta del servidor con revisión de rol (sección 4).
- Se registra en la bitácora quién exportó qué.

---

## 2. Componentes que se reusan en todas las pantallas

| Componente | Regla | Cartas |
|---|---|---|
| Insignia de estado | Punto de 8 px + palabra, con el color del rol (sección 3.3) | `iro-005`, `iro-024` |
| Dinero y folios | Geist Mono con `font-variant-numeric: tabular-nums`, alineado a la derecha, formato `Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })` | `dis-039` |
| Fechas | `Intl.DateTimeFormat('es-MX')`; relativas («hace 2 h») solo en el tablero, con la fecha completa en `title` | `dis-091` |
| Botón principal | Uno por vista, `--lav` con texto blanco (4.95:1) | `dis-051`, `dis-006` |
| Botón deshabilitado | Dice qué falta, no solo se pone gris | `dis-140` |
| Estado vacío | Frase que explica y una acción: «Aún no hay pedidos por enviar. Los nuevos aparecen aquí en cuanto se pagan.» | `dis-141` (referencias: nicelydone.club, checklist.design) |
| Error | Qué pasó, qué hacer y botón para reintentar; anunciado con `role="alert"` | `dis-141`, `dis-115` |
| Carga | Esqueleto con la forma real; nunca retrasos falsos | `dis-025` |
| Logo del panel | Lleva al inicio del panel, con `aria-label` | `dis-053` |
| Cambio de modo | Visible en la barra, no escondido en la cuenta; respeta `prefers-color-scheme` y se recuerda | `dis-130`, `iro-001` |
| Atajos | Tabla de atajos («/» para buscar, «g p» para ir a pedidos), si se agregan | `iro-035` (doc-keys) |

**Movimiento:**
- Solo cambios de estado: 160 ms para hover y foco, 280 ms para paneles, con las mismas curvas de la tienda (`DESIGN.md` §6).
- Con `prefers-reduced-motion` solo opacidad.
- El panel no lleva momento firma (`dis-023`).

**En el celular (360 px):**
- Las tablas largas pasan a tarjetas apiladas, con folio, estado y total arriba (`dis-027`).
- Objetivos táctiles de 44 px o más.
- El botón principal va fijo abajo en el detalle del pedido.
- Probar en el marco real de un teléfono (`dis-092`) y con axe, como la tienda.

---

## 3. Tokens

### 3.1 Se reusan tal cual de la tienda (`web/src/app/(frontend)/globales.css`)

- **Color:** `--lav`, `--lav-dark`, `--lav-light`, `--cream`, `--dark`, `--muted`, `--error`, `--linea` y `--linea-fuerte`, más los colores de línea (`--teal`, `--green`, `--lime`) solo para chips de categoría.
- **Letras:** `--f-texto` (Inter Tight) para toda la interfaz y `--f-mono` (Geist Mono) para cifras. Fraunces solo en el saludo del tablero, si acaso.
- **Escala y espacio:** de `--t-xs` a `--t-lg`; los tamaños display no se usan en el panel. Espaciado de 4 px y radios `--r-sm` y `--r-md`.
- **Movimiento:** `--d-rapida`, `--d-media`, `--ease-salida` y `--ease-entrada`.

### 3.2 Modo oscuro (nuevo; la tienda no lo tiene)

Calculado con la fórmula WCAG 2.x y truncado a dos decimales.

| Token | Hex | Contraste |
|---|---|---|
| `--o-fondo` | `#14101D` | — |
| `--o-superficie` | `#1E1830` | — |
| `--o-superficie-2` | `#2A2240` | — |
| `--o-texto` | `#EEE9F8` | 15.73 sobre fondo; 14.36 sobre superficie |
| `--o-muted` | `#B3A9C9` | 8.41 sobre fondo; 7.68 sobre superficie; 6.73 sobre superficie-2 |
| `--o-lav` (acento y botón) | `#A58BEA` | 6.08 sobre superficie; texto `--o-fondo` sobre él: 6.66 |

### 3.3 Roles de estado (`iro-005`: los componentes solo leen roles)

| Rol | Texto claro (sobre `--cream`) | Fondo claro (texto `--dark`) | Texto sobre su fondo | Oscuro (sobre `--o-superficie`) |
|---|---|---|---|---|
| ok | `#2F6B12` · 6.12 | `#E6F2D6` · 15.35 | 5.57 | `#9BD45B` · 9.73 |
| aviso | `#8A5A00` · 5.59 | `#FBEBC8` · 15.17 | 5.02 | `#F2B94B` · 9.61 |
| peligro | `#B42335` · 6.12 | `#FBE1E4` · 14.46 | 5.25 | `#FF8A93` · 7.57 |
| info | `#5A40A0` · 7.40 | `#EDE8FB` · 14.92 | 6.55 | `#C4B2F5` · 8.98 |
| neutro | `#5C5470` · 6.70 | `--lav-pale` | — | `--o-muted` |

`--muted` sobre blanco da 7.10 y `--lav-dark` sobre blanco 7.84.

### 3.4 Series de gráficas

Objetos gráficos, con mínimo 3:1 (WCAG 1.4.11):
- **Claro, sobre blanco:** `#7B5FC0` 4.95 · `#1D8587` 4.41 · `#5E8C1F` 4.00 · `#B7791F` 3.64.
- **Oscuro, sobre superficie:** `#A58BEA` 6.08 · `#2BBCBE` 7.35 · `#8CC63F` 8.35 · `#D4E04A` 11.85.

La serie principal va siempre en morado. Las demás solo cuando se comparan líneas de producto.

### 3.5 Cómo llegan al panel de Payload

Payload pinta su panel con sus propias variables, declaradas dentro de `@layer payload-default` en `node_modules/@payloadcms/ui/dist/scss/colors.scss` y `app.scss`.

En `src/app/(payload)/custom.scss`:
- `--font-body` y `--font-mono` → Inter Tight y Geist Mono, los mismos archivos autoalojados de la tienda.
- `--style-radius-s` y `--style-radius-m` → 8 y 16 px.
- `html[data-theme='light']` y `html[data-theme='dark']`:
  - `--theme-bg`;
  - los escalones `--theme-elevation-0` a `-1000` que tocan fondo, superficie, borde y texto;
  - `--theme-success-*`, `--theme-warning-*` y `--theme-error-*` con los valores de 3.3.

Revisar cada par con una página de contraste en vivo (`iro-007`, `iro-004`) y con axe en los dos modos. Probar los estados de cada componente en un banco de pruebas (`iro-036`).

---

## 4. Librerías sugeridas

Versiones y licencias consultadas en npm el 2026-12-11.

| Para | Librería | Licencia | Nota |
|---|---|---|---|
| Tablas propias (tablero, bitácora) | `react-aria-components` 1.23 (**ya instalada**) | Apache-2.0 | `Table` con orden, selección y teclado accesibles. Primera opción: no suma dependencias |
| Tablas con mucha lógica | `@tanstack/react-table` 9.3 (+ `@tanstack/react-virtual` 3.14 si pasa de 500 filas) | MIT | Sin estilos; se pinta con los tokens. Solo si `react-aria` no alcanza |
| Gráficas | `recharts` 3.11 | MIT | SVG y compatible con React 19. Una gráfica de barras y una de línea bastan. Siempre con tabla equivalente o resumen en texto |
| Gráficas (alternativa ligera) | `@visx/xychart` 4.0 | MIT | Más control y menos peso; más código |
| Excel | `exceljs` 4.4 | MIT | En el servidor, en una ruta de Next con revisión de rol: números como números, fechas como fechas, formato `"$"#,##0.00` y encabezado fijo. Última publicación: 2024-12-20; anotarlo como riesgo de mantenimiento |
| CSV y JSON | `@payloadcms/plugin-import-export` 3.96 | MIT | Oficial de Payload. Si exporta `.xlsx` no está verificado: `[POR VERIFICAR]`. Su versión debe ser igual a la de `payload` (hoy 3.94; pide 3.96) |
| Comercio | `@payloadcms/plugin-ecommerce` 3.96 | MIT | Trae cupones y carritos. Antes de adoptarlo, revisar si choca con `src/comercio` (ADR 0002). Si choca, cupones propios |
| Fechas y dinero | `Intl` del navegador | — | Sin dependencia. `date-fns` solo si hace falta aritmética de fechas |

**Evitar:**

| Librería | Por qué |
|---|---|
| `xlsx` (SheetJS) de npm | Se quedó en 0.18.5; las versiones nuevas solo salen por su propio CDN |
| `highcharts` | Licencia comercial |
| `@mui/x-data-grid-pro` | Licencia comercial; trae otro sistema de diseño |
| `ag-grid` | La edición community es MIT, pero lo útil está en la enterprise y trae su propio estilo |
| `echarts` | Apache-2.0 y bueno, pero pesado para cuatro gráficas |

---

## 5. Qué evitar

- **Rehacer el panel de Payload** o reemplazar su navegación (`dis-091`).
- **Vidrio, 3D, partículas, fondos animados y efectos de cursor** en el panel: `dis-041`, `dis-093`, `dis-148` a `dis-163`, `iro-011` a `iro-019`. Restan contraste y velocidad, y el panel se usa en el teléfono.
- **Mascotas que avisan el estado** (`dis-116`) y menús gooey o push back (`dis-078`): son para producto, no para trabajo diario.
- **Contar cifras** (`dis-069`, `iro-025`) y transiciones largas en acciones repetidas (`dis-059`).
- **Color como único aviso:** todo estado lleva palabra.
- **El morado en títulos o fondos grandes:** solo en la acción principal.
- **Turquesa, verde o lima como texto:** dan 2.19:1 y menos (`DESIGN.md`).
- **Validar en el navegador:**
  - rol, precio, cantidad, cupón y estado se revisan en el servidor;
  - pasar las 14 pruebas de `des-002` contra `/admin` y las rutas de exportación.
- **Inyección de fórmulas en Excel:** si un nombre o dirección empieza con `=`, `+`, `-` o `@`, anteponer un apóstrofo o escribir la celda como texto.
- **Exportar más datos personales de los necesarios**, o dejar el archivo en una carpeta pública (`des-003`).
- **Cifras inventadas** en capturas o demos del panel.

---

## 6. Huecos en la baraja

No inventé cartas. Faltan reels o fuentes sobre:

1. **Tablas de datos densas:**
   - orden por columna, columnas fijas, densidad cómoda o compacta;
   - selección masiva, paginación o scroll;
   - cómo se ven en el celular.
2. **Visualización de datos:**
   - qué gráfica contesta qué pregunta;
   - color de series, ejes y etiquetas;
   - descripción accesible y tabla equivalente.
   - Fuera de la baraja, André tiene instalada la skill `dataviz` de Claude Code, que cubre esto.
3. **Filtros y búsqueda:** facetas, rangos de fechas, filtros guardados y cómo mostrar los filtros activos.
4. **Formularios largos:**
   - validación en línea, guardado automático y borradores;
   - aviso al salir sin guardar.
5. **Acciones destructivas:** confirmar contra deshacer, y avisos breves (toasts) con «Deshacer».
6. **Permisos y auditoría:** cómo mostrar una matriz de roles y una bitácora que se lea bien.
7. **Exportar a Excel:** formato de celdas, nombres de archivo y seguridad (inyección de fórmulas).
8. **Tarjetas de indicadores:** comparación contra el periodo anterior y cuándo usar sparkline.

Se pueden pedir a Uatu con esos temas.

## 7. Orden sugerido para SUMAR

1. Tema en `custom.scss` (claro y oscuro), con axe en los dos modos.
2. Celdas de estado, dinero y existencias, y filtros guardados en Pedidos.
3. Tablero en bloques grises (`dis-064`), luego con datos reales.
4. Bitácora y rol `operador`, si André lo aprueba.
5. Cupones, decidiendo antes si con el plugin oficial o con reglas propias.
6. Exportar a Excel.
7. Pruebas de recorrido del panel a 360 y 1440 px, y las 14 pruebas de `des-002`.
