# ecorce_epicea.py <dossier du relevé> <assets/reel> : l'écorce des épicéas, de petites écailles grises et brunes.
# Relevé « bark_platanus » (Poly Haven, CC0), le plus proche des troncs du Vercors : on y ôte les grandes ondulations du platane, on égalise les plages claires
# et sombres pour que la répétition ne se voie pas, et on le ramène à la couleur du tronc relevé (tronc_diff). Écrit epicea_diff.webp et epicea_nor_gl.webp.
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
S, D = sys.argv[1:3]; TEINTE = np.array([.099, .079, .061])
def lire(n): return np.asarray(Image.open(os.path.join(S, n)).convert('RGB'), np.float32) / 255
def flou(a, s): return np.stack([gaussian_filter(a[..., k], s, mode='wrap') for k in range(a.shape[-1])], -1)
c = lire('bark_platanus.jpg') ** 2.2; l = c.mean(-1, keepdims=True); bas = flou(l, 70); c = c * (l.mean() / bas) ** .85
g = c.mean(-1, keepdims=True); c = g + (c - g) * .85; c *= TEINTE / c.mean((0, 1)); print('moyenne', c.mean((0, 1)).round(3), 'écart', c.std((0, 1)).round(3))
Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(os.path.join(D, 'epicea_diff.webp'), quality=88, method=6)
n = lire('bark_platanus_nor_gl_1k.jpg') * 2 - 1; p = n[..., :2] / np.maximum(n[..., 2:], .25); p -= flou(p, 16); p *= 1.15; p = np.clip(p, -2, 2)
n = np.concatenate([p, np.ones_like(p[..., :1])], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); print('pente', np.abs(p).mean().round(3))
Image.fromarray(((n * .5 + .5) * 255 + .5).astype(np.uint8)).save(os.path.join(D, 'epicea_nor_gl.webp'), quality=90, method=6)
