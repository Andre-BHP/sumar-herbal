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
