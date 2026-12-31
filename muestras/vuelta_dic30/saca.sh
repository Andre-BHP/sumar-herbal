# bash saca.sh c1   → captura las seis láminas del camino y arma la vista de revisión
c=$1; for s in portada patio producto bolsa panel; do node foto.mjs "$c.html?$s" ${c}_$s.png 1440 900 & done; node foto.mjs "$c.html?portada_m" ${c}_portada_m.png 390 844; wait
python hoja.py "$TEMP/v.png" 640 ${c}_portada.png,${c}_portada_m.png ${c}_patio.png,${c}_producto.png ${c}_bolsa.png,${c}_panel.png
