#!/bin/bash
# joue.sh <nom> "<ligne>" : un tour de jeu à la main (pilote.mjs), puis attend sa photo. Rend le chemin de la photo et ce qui est écrit à l'écran.
n=$1; l=$2; cd /tmp/t || exit 1
k0=$(ls cap/${n}_*.jpg 2>/dev/null | wc -l); echo "$l" >> "$n.cmd"
for i in $(seq 1 60); do k=$(ls cap/${n}_*.jpg 2>/dev/null | wc -l); [ "$k" -gt "$k0" ] && break; sleep .5; done
sleep .4; f=$(ls cap/${n}_*.jpg | tail -n 1); echo "/tmp/t/$f"; tail -n 1 "$n.log" | cut -c1-900
