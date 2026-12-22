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
