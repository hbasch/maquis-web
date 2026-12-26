#!/bin/bash
# vers.sh <nom> <x> <z> : demande l'angle à tourner et la distance jusqu'à un point du décor ; la réponse se lit dans <nom>.log ou par tourne.sh <nom> 1
echo "js \"vers $2 $3 tourne \" + (Math.atan2(Math.sin(J.cy - Math.atan2($2 - J.c.x, $3 - J.c.z)), Math.cos(J.cy - Math.atan2($2 - J.c.x, $3 - J.c.z))) * 57.2958).toFixed(0) + \" dist \" + Math.hypot($2 - J.c.x, $3 - J.c.z).toFixed(1) + \" @\" + J.c.x.toFixed(1) + \",\" + J.c.z.toFixed(1) + \" cy \" + J.cy.toFixed(2)" >> "/tmp/t/$1.cmd"
