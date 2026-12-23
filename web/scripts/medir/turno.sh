#!/bin/sh
# Espera el turno para medir (C:/dev/MIDIENDO, uno a la vez en esta computadora), corre lo que se le pase y lo suelta.
# Uso: sh scripts/medir/turno.sh "comando; otro comando"
T=C:/dev/MIDIENDO
until mkdir "$T" 2>/dev/null; do
  # Con más de 30 minutos quedó olvidada: se toma.
  [ -n "$(find "$T" -maxdepth 0 -mmin +30 2>/dev/null)" ] && break
  sleep 0.2
done
echo "SUMAR $(date '+%F %H:%M')" > "$T/quien.txt"
trap 'grep -q "^SUMAR" "$T/quien.txt" 2>/dev/null && rm "$T/quien.txt" && rmdir "$T"' EXIT INT TERM
eval "$1"
