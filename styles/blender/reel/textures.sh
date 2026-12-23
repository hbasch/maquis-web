#!/bin/sh
# Textures du test réaliste, Poly Haven (CC0) : miroir Hugging Face pour les matières, copie GitHub zuujis-cc0 pour l'écorce du sapin scanné
U=https://huggingface.co/datasets/hanshuo123i/polyhaven-textures-1k/resolve/main; D=$(dirname $0)/../../assets/reel; T=${2:-/tmp/reel/tex}; F=$1/polyhaven-models-nature-2/fir_tree_01/1k/textures; mkdir -p $D $T
for t in snow_01 snow_02 snow_03 wood_planks_grey; do for m in diff nor_gl; do curl -sfL --retry 3 --retry-all-errors $U/$t/${t}_${m}_1k.jpg -o $T/${t}_$m.jpg || echo MANQUE $t $m & done; done; wait
cp $F/fir_tree_01_trunk_a_diff_1k.jpg $T/tronc_diff.jpg; cp $F/fir_tree_01_trunk_a_nor_gl_1k.jpg $T/tronc_nor_gl.jpg; cp $F/fir_tree_01_bark_diff_1k.jpg $T/branche_diff.jpg; cp $F/fir_tree_01_bark_nor_gl_1k.jpg $T/branche_nor_gl.jpg
curl -sfL https://huggingface.co/datasets/TontonTremblay/env_map_hdri/resolve/main/snowy_forest_path_01_2k.hdr -o $T/ciel.hdr
python3 - $T $D <<'P'
import sys, glob, os, cv2; from PIL import Image
for f in sorted(glob.glob(sys.argv[1] + '/*.jpg')):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGB'); im = im.resize((512, 512)) if n.startswith('branche') else im; im.save(f'{sys.argv[2]}/{n}.webp', quality=80, method=6)
cv2.imwrite(sys.argv[2] + '/ciel.hdr', cv2.resize(cv2.imread(sys.argv[1] + '/ciel.hdr', -1), (256, 128), interpolation=cv2.INTER_AREA))
P
ls -la $D
