#!/bin/sh
# Regenera solo los módulos de src/patio desde la fuente (sin rehacer imágenes ni fuentes). Desde web/.
sed -n '1,/^tam = {}/p' scripts/patio.py | sed '/^tam = {}/d; s#Path(__file__).resolve().parents\[1\]#Path.cwd()#' | python - && node --check --input-type=module < src/patio/escena.js && echo "escena.js lista"
