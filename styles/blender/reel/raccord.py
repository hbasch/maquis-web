# raccord.py <arbres.glb> : après pieds.py. Le bas du relevé s'évasait par-dessus le pied refait : une marche dentelée faisait le tour de chaque tronc.
# On rentre ce bord sous le pied, de 3 mm, et le relevé en ressort peu à peu entre 58 et 70 cm. Écrit sur place ; le repasser ne change plus rien (le fichier s'en souvient).
import sys, os, math, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
G_ = Glb(sys.argv[1]); M = G_.marque('grand_trunk_a')
if M.get('raccord'): sys.exit('raccord déjà fait')
A, P, I = G_.maille('grand_trunk_a'); P = P.copy(); C = np.array([.036, -.040]); pied = (A['TEXCOORD_0'][:, 0] == 32768) & (A['COLOR_0'][:, 1] / 255. > .505)
F = BVHTree.FromPolygons([Vector(q) for q in P], [tuple(map(int, f)) for f in I if pied[f].all()])
def rayon(a, y): o = Vector((C[0] + math.cos(a), y, C[1] + math.sin(a))); h = F.ray_cast(o, Vector((-math.cos(a), 0, -math.sin(a)))); return 1 - h[3] if h[0] else np.nan
k = 0
for i in np.flatnonzero(~pied & (P[:, 1] < .70)):
    d = P[i, [0, 2]] - C; r, a, y = math.hypot(*d), math.atan2(d[1], d[0]), P[i, 1]; R = np.nanmean([rayon(a + e, min(y, .575)) for e in (-.08, 0, .08)])
    if not np.isfinite(R): continue
    w = np.clip((.70 - y) / .12, 0, 1); w = w * w * (3 - 2 * w); n = r + (min(r, R - .003) - r) * w; P[i, [0, 2]] = C + d * n / r; k += abs(n - r) > 5e-4
for i in np.flatnonzero(pied & (P[:, 1] > .56)): d = P[i, [0, 2]] - C; r = math.hypot(*d); P[i, [0, 2]] = C + d * (1 - .008 * min(1, (P[i, 1] - .56) / .06) / r)   # et le haut du pied rentre sous le relevé
print('points rentrés', k, 'sur', (~pied & (P[:, 1] < .70)).sum())
G_.remplace('grand_trunk_a', P, A['NORMAL'] / 127., I, A['COLOR_0'] / 255., A['TEXCOORD_0'], {**M, 'raccord': 1}); G_.sauve(sys.argv[1])
