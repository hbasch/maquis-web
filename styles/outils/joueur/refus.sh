#!/bin/bash
# refus.sh <page.html> <nom> <fichier de lignes : SAUT|JUSQUA|ARRET|JAMAIS|autres options> (deux gestes : « l'un;l'autre ») : le robot refuse un geste, puis un autre ; un résumé par ligne dans <nom>.txt ; la liste : refus.txt
cd "$(dirname "$0")"; i=0
while IFS='|' read -r S J A R X; do [ -z "$S" ] && continue; i=$((i+1)); F="$2_$i"
  env $X PAGE_HTML="$1" PRE="$F" SAUT="$S" ${J:+JUSQUA="$J"} CAPS=0 TEXTE=1 ARRET="$A" MAX=24 JAMAIS="${R//;/|}" timeout 900 node joueur.mjs > "$F.log" 2>&1
  { echo "== $F | $S | refuse : $R | $(grep -- '--- total' "$F.log" | cut -c1-40) | $(grep -c ABANDON "$F.log") abandon | $(grep -m1 'SANS VOIX' "$F.log" | cut -c1-20) | $(grep -m1 'ERREURS' "$F.log" | cut -c1-60)"; grep '!!\|ABANDON' "$F.log" | cut -c1-200 | head -4; } >> "$2.txt"
done < "$3"
echo FINI >> "$2.txt"
