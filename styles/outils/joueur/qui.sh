#!/bin/bash
# qui.sh : le numéro de chaque robot en cours et son nom (PRE)
for p in $(pgrep -f "^node joueur2?\.mjs"); do echo "$p $(tr '\0' '\n' < /proc/$p/environ 2>/dev/null | grep '^PRE=')"; done
