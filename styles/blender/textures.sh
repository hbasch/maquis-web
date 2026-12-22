#!/bin/sh
# Textures Poly Haven (CC0), prises sur le miroir Hugging Face hanshuo123i/polyhaven-textures-1k
U=https://huggingface.co/datasets/hanshuo123i/polyhaven-textures-1k/resolve/main; D=$(dirname $0)/../assets/tex; mkdir -p $D /tmp/ph/full
for t in forest_leaves_02 mud_forest forest_ground_04 leaves_forest_ground bark_brown_02 brown_planks_09 rock_boulder_dry rusty_metal_sheet denim_fabric_04; do # forest_leaves_02 : la couleur s appelle autrement, voir material-index.jsonl
 for m in diff nor_gl; do ( curl -sfL $U/$t/${t}_${m}_1k.jpg -o /tmp/ph/full/${t}_$m.jpg && python3 -c "
import sys; from PIL import Image; im=Image.open(sys.argv[1]).convert('RGB'); im.save(sys.argv[2],quality=int(sys.argv[3]))" /tmp/ph/full/${t}_$m.jpg $D/${t}_$m.webp $([ $m = diff ] && echo 80 || echo 78) || echo MANQUE $t $m ) & done; done; wait; ls -la $D
