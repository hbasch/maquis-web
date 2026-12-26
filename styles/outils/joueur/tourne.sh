#!/bin/bash
# donne l’angle à tourner lu dans la dernière réponse de pilote_ou.txt (partie après « -> »), pour le repère n° $2 (1 par défaut) ; /tmp/t = le dossier où tourne pilote.mjs
tail -n 1 /tmp/t/$1.log | grep -o "\-> .*" | grep -oE "tourne -?[0-9]+" | sed -n "${2:-1}p" | cut -d' ' -f2
