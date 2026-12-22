#!/bin/sh
# Tout refaire depuis Blender : atlas, camp, arbres, puis quantification glTF (sans WebAssembly à la lecture)
set -e; cd "$(dirname "$0")"; A=../assets
[ "$1" = tout ] && { python3 atlas.py /tmp/atlas; python3 pack.py /tmp/atlas $A; sh textures.sh; }
python3 camp.py $A 2>&1 | grep -E "Error|File|PLACE|not valid" || true
GT=${GT:-npx -y @gltf-transform/cli}
for f in camp arbres camp_fw arbres_fw; do $GT quantize $A/$f.glb $A/$f.q.glb --quantize-color 8 --quantize-normal 8 --quantize-texcoord 12 >/dev/null; mv $A/$f.q.glb $A/$f.glb; done
