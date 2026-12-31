# bash saca.sh 1|2|3 [bn]
c=$1;b=${2:+-bn};d=${2:+bn/};mkdir -p "$TEMP/sumar";for s in portada patio producto bolsa panel; do node foto.mjs "n$c.html?$s$b" ${d}c${c}_$s.png 1440 900 & done; node foto.mjs "n$c.html?portada_m$b" ${d}c${c}_portada_m.png 390 844; wait
python ../hoja.py "$TEMP/v.png" 640 ${d}c${c}_portada.png,${d}c${c}_portada_m.png ${d}c${c}_patio.png,${d}c${c}_producto.png ${d}c${c}_bolsa.png,${d}c${c}_panel.png
