#!/bin/bash
# bati.sh NNN PORT : construit la page complète et la page légère, sert la légère
N=$1; P=$2; cd "$(dirname "$(readlink -f "$0")")/../../.." && rm -rf /tmp/dv$N /tmp/al$N && PAGE=vrai PHOTOS=/tmp/photos_pub/photos.js OUT_DIR=/tmp/dv$N timeout 280 npx vite build -c styles/vite.config.js > /tmp/b$N.log 2>&1; echo code $?
node styles/outils/alleger.mjs /tmp/dv$N/jour.html /tmp/al$N/camp > /tmp/al$N.log 2>&1; tail -1 /tmp/al$N.log | cut -c1-120
(cd /tmp && nohup python3 -m http.server $P --bind 127.0.0.1 --directory /tmp/al$N > /tmp/srv$P.log 2>&1 & echo $! > /tmp/srv$P.pid); sleep .6; curl -s -o /dev/null -w "$P %{http_code}\n" http://127.0.0.1:$P/camp/
