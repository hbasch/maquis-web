#!/bin/bash
# va.sh <nom> <x> <z> [secondes de marche] : regarde vers un point du décor (le regard est posé d'un coup), puis marche ; attend la photo
/tmp/t/joue.sh "$1" "js [J.cy = Math.atan2($2 - J.c.x, $3 - J.c.z), Math.hypot($2 - J.c.x, $3 - J.c.z).toFixed(2), J.c.x.toFixed(2), J.c.z.toFixed(2)].join(' ')" | tail -1 | grep -o "\-> .*" | cut -c1-90
[ -n "$4" ] && /tmp/t/joue.sh "$1" "w $4; . .3" | cut -c1-260
