# planche.py <sim.bin> <nx> <nz> <sortie.webp> <couches 1|2> <plafond> [z haut en cellules] [tuile l h] [n images] [fondu] [qualite]
# met les images du feu calculé dans une planche de 8 x 8, en boucle ; la valeur gardée est la racine de la lumière, pour ne pas perdre les pointes
import sys, numpy as np
from PIL import Image
b, nx, nz, out, C, M = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], int(sys.argv[5]), float(sys.argv[6]); o = {k: v for k, v in (a.split('=') for a in sys.argv[7:])}
zt = int(o.get('haut', nz)); tw, th = int(o.get('l', nx)), int(o.get('h', zt)); L = int(o.get('n', 64)); F = int(o.get('fondu', 14)); cols = int(o.get('cols', 8)); q = int(o.get('q', 82)); x0 = int(o.get('x0', 0)); x1 = int(o.get('x1', nx))
a = np.fromfile(b, np.float32).reshape(-1, 4, nz, nx)[:, :2]; print(a.shape); assert len(a) >= L + F
r = a[:L].copy()
for i in range(F): k = i / F; k = k * k * (3 - 2 * k); r[i] = a[L + i] * (1 - k) + a[i] * k
print('max', r.max(), 'p99.9', np.percentile(r[r > 1e-4], [50, 90, 99, 99.9]))
if C == 1: r = r.sum(1, keepdims=True)
r = r[:, :, :zt, x0:x1]; rows = (L + cols - 1) // cols; S = np.zeros((rows * th, cols * tw * C), np.uint8)
# les bords de la tuile s'éteignent : rien ne déborde sur la voisine
bx = np.clip(np.minimum(np.arange(tw) + .5, tw - np.arange(tw) - .5) / (tw * .05), 0, 1); bz = np.clip((th - np.arange(th) - .5) / (th * .06), 0, 1); B = np.outer(bz * bz * (3 - 2 * bz), bx * bx * (3 - 2 * bx))
for i in range(L):
    for c in range(C):
        im = np.asarray(Image.fromarray(r[i, c]).resize((tw, th), Image.LANCZOS)) if (tw, th) != r.shape[:1:-1] else r[i, c]; v = np.sqrt(np.clip(im / M, 0, 1)) * B; S[i // cols * th:(i // cols + 1) * th, (c * cols + i % cols) * tw:(c * cols + i % cols + 1) * tw] = (v[::-1] * 255 + .5).astype(np.uint8)
Image.fromarray(S).convert('RGB').save(out, quality=q, method=6); import os; print(S.shape, os.path.getsize(out), 'octets')
