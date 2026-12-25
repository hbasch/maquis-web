#!/bin/bash
# singes.sh <build> <première graine> <dernière graine> [variables…] : des parties entières par un joueur maladroit, deux à la fois
B=$1; A=$2; Z=$3; shift 3
for g in $(seq $A $Z); do
  while [ $(jobs -rp | wc -l) -ge 2 ]; do sleep 1; done
  V=feu; M=pain,chandail,couteau; X=""; case $((g % 4)) in 1) V=eau; M=photo,souliers,pain;; 2) M=couteau,souliers,photo; X="BAIES=3";; 3) X="LIEVRE=1";; esac
  env $X "$@" SINGE=$g PAGE_HTML=$B/jour.html PRE=sg$g CAPS=0 LIBRE=1 ARRET=240 MAX=60 VOTE=$V MUS=$M node joueur.mjs > sg$g.log 2>&1 &
done; wait; echo fini > singes.fin
