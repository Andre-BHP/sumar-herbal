#!/bin/sh
# Espera el turno para medir (C:/dev/MIDIENDO, uno a la vez en esta computadora), corre lo que se le pase y lo suelta.
# La fila está en C:/dev/FILA_MEDICION.txt, un nombre por línea: solo entra quien está en la primera, y al entrar borra su línea.
# Uso: sh scripts/medir/turno.sh "comando; otro comando"
T=C:/dev/MIDIENDO F=C:/dev/FILA_MEDICION.txt YO=SUMAR
primero() { tr -d '\r' < "$F" 2>/dev/null | grep -m1 . ; }
tr -d '\r' < "$F" 2>/dev/null | grep -qx "$YO" || {
  [ -s "$F" ] && [ -n "$(tail -c1 "$F" | tr -d '\n')" ] && echo >> "$F"
  echo "$YO" >> "$F"
}
while :; do
  if [ "$(primero)" = "$YO" ]; then
    mkdir "$T" 2>/dev/null && break
    # Con más de 30 minutos quedó olvidada: se toma.
    [ -n "$(find "$T" -maxdepth 0 -mmin +30 2>/dev/null)" ] && break
  fi
  sleep 1
done
echo "$YO $(date '+%F %H:%M')" > "$T/quien.txt"
trap 'grep -q "^$YO" "$T/quien.txt" 2>/dev/null && rm "$T/quien.txt" && rmdir "$T"' EXIT INT TERM
sed -i "0,/^$YO\r*\$/{/^$YO\r*\$/d}" "$F"
eval "$1"
