# pieds.py <arbres.glb> : le pied du grand sapin. Le relevé avait gardé une motte de terre autour du tronc ; enfoncée dans le sol, elle faisait à chaque arbre
# une jupe noire à bord net, bien plus large que le tronc. On garde le relevé au-dessus de 44 cm et on refait dessous un pied d'épicéa : un évasement court,
# six racines traçantes qui plongent dans la terre. Écrit sur place dans grand_trunk_a ; le repasser ne change plus rien (le fichier s'en souvient).
# COLOR_0 : rouge = creux (l'ombre entre deux racines), vert = .5 + la moitié de ce que la mousse et les aiguilles y couvrent, bleu = 1 : l'écorce posée par le monde (matieres.js, « tronc »).
import sys, os, math, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb, bruit, mailler, alleger
G_ = Glb(sys.argv[1]); COUPE = .44
if G_.marque('grand_trunk_a').get('pied'): sys.exit('pied déjà fait')
A, P, I = G_.maille('grand_trunk_a')
arbre = BVHTree.FromPolygons([Vector(q) for q in P], [tuple(map(int, f)) for f in I])

# le tour du tronc relevé, tous les 5 degrés, de 44 à 66 cm ; au-dessous on le prolonge en l'arrondissant
NA = 72; C = np.array([.036, -.040]); YS = np.arange(COUPE, .68, .02)
def rayon(a, y): o = Vector((C[0] + math.cos(a) * 1.2, y, C[1] + math.sin(a) * 1.2)); h = arbre.ray_cast(o, Vector((-math.cos(a), 0, -math.sin(a)))); return 1.2 - h[3] if h[0] else np.nan
TOUR = np.array([[rayon(2 * math.pi * k / NA, y) for k in range(NA)] for y in YS]); TOUR = np.where(np.isfinite(TOUR), TOUR, np.nanmedian(TOUR)); TOUR = np.clip(TOUR, .09, .22)
f = np.fft.rfft(TOUR, axis=1); f[:, 9:] = 0; TOUR = np.fft.irfft(f, NA, axis=1); BAS = np.fft.rfft(TOUR[:3].mean(0)); BAS[5:] = 0; BAS = np.fft.irfft(BAS, NA)

rng = np.random.default_rng(1943)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
# les racines : angle, longueur, grosseur, hauteur où elle quitte le tronc, courbure ; deux d'entre elles fourchent
RACINES = [(.20, .56, .068, .26, .5), (1.22, .38, .040, .17, -.7), (2.36, .58, .064, .27, -.45), (3.30, .42, .038, .18, .6), (4.30, .54, .060, .25, .35), (5.46, .45, .046, .20, -.55), (.62, .57, .030, .10, .9), (4.02, .58, .030, .11, -.8)]
def axe(a, L, r, H, c, N=16):
    l = []
    for k in range(N + 1):
        s = k / N; d = .055 + (L - .055) * s; t = a + c * s * s * .8; y = H * math.exp(-(d - .055) / .15) - .004 - .055 * s + .012 * math.sin(9 * s + a * 5); l.append((C[0] + math.cos(t) * d, y, C[1] + math.sin(t) * d, 1.12 * r * (1 - .60 * s)))
    return np.array(l)
AXES = [axe(*q) for q in RACINES]
def champ(P):
    x, y, z = P[..., 0] - C[0], P[..., 1], P[..., 2] - C[1]; d = np.hypot(x, z); a = (np.arctan2(z, x) / (2 * math.pi) * NA) % NA; i = np.floor(a).astype(int) % NA; f = a - np.floor(a)
    k = np.clip((y - COUPE) / .02, 0, len(YS) - 1.001); m = np.floor(k).astype(int); g = k - m; lit = lambda T_, r: T_[r, i] * (1 - f) + T_[r, (i + 1) % NA] * f
    haut = lit(TOUR, m) * (1 - g) + lit(TOUR, np.minimum(m + 1, len(YS) - 1)) * g; bas = BAS[i] * (1 - f) + BAS[(i + 1) % NA] * f
    w = np.clip((COUPE - y) / .16, 0, 1); w = w * w * (3 - 2 * w); r = haut * (1 - w) + (bas * .55 + BAS.mean() * .45) * w + .052 * np.exp(-np.maximum(y, -.04) / .115) * w - .004 * np.clip((y - .50) / .06, 0, 1) + .0035 * np.clip(1 - np.abs(y - COUPE) / .05, 0, 1)
    D = (d - r) * .93
    for X in AXES:
        e = np.full(P.shape[:-1], 9.)
        for u, v in zip(X[:-1], X[1:]):
            w_ = v[:3] - u[:3]; t = np.clip(((P - u[:3]) @ w_) / (w_ @ w_), 0, 1); q = P - u[:3] - t[..., None] * w_; q[..., 1] *= .86; e = np.minimum(e, np.linalg.norm(q, axis=-1) - (u[3] + (v[3] - u[3]) * t))
        D = smin(D, e, .056)
    bas_ = np.clip((COUPE - y) / .1, 0, 1); return D + bas_ * (.013 * (bruit(P * [22, 10, 22], 1) - .5) + .006 * (bruit(P * [55, 33, 55], 2) - .5))

# de la forme à la maille (un point par case traversée), puis allégée
h = .0135; X = [np.arange(-.60, .66, h), np.arange(-.24, .66, h), np.arange(-.64, .58, h)]; G = np.stack(np.meshgrid(*X, indexing='ij'), -1); D = np.concatenate([champ(G[k:k + 12]) for k in range(0, len(X[0]), 12)])
V, Q = alleger(*mailler(D, X), 1100)
e = 1e-3; Nn = np.stack([champ(V + np.eye(3)[k] * e) - champ(V - np.eye(3)[k] * e) for k in range(3)], -1); Nn /= np.linalg.norm(Nn, axis=1)[:, None]; fn = np.cross(V[Q[:, 1]] - V[Q[:, 0]], V[Q[:, 2]] - V[Q[:, 0]]); inv = (fn * Nn[Q].mean(1)).sum(1) < 0; Q[inv] = Q[inv][:, ::-1]; print('faces retournées', inv.sum(), 'sur', len(Q))
garde = V[Q][:, :, 1].min(1) < .60; Q = Q[garde]; u = np.unique(Q); z = -np.ones(len(V), int); z[u] = np.arange(len(u)); V, Nn, Q = V[u], Nn[u], z[Q]
# les creux : ce qu'un point voit du ciel, entre les racines et au ras du sol
sol = BVHTree.FromPolygons([Vector(q) for q in V] + [Vector(q) for q in ((-3, -.01, -3), (3, -.01, -3), (3, -.01, 3), (-3, -.01, 3))], [tuple(map(int, f)) for f in Q] + [(len(V), len(V) + 2, len(V) + 1), (len(V), len(V) + 3, len(V) + 2)])
R = rng.normal(size=(72, 3)); R /= np.linalg.norm(R, axis=1)[:, None]; ao = np.zeros(len(V))
for i, (q, w) in enumerate(zip(V, Nn)):
    q = q.copy(); q[1] = max(q[1], .012); L = R * np.sign(R @ w)[:, None]; po = L @ w; t = sum(k for l, k in zip(L, po) if sol.ray_cast(Vector(q + w * .006), Vector(l), .30)[0] is None); ao[i] = t / po.sum()
mous = np.clip(1 - V[:, 1] / .34, .06, 1); col = np.stack([np.clip(.30 + .78 * ao, 0, 1), .5 + .5 * mous, np.ones(len(V)), np.ones(len(V))], 1); print('creux', np.percentile(ao, [5, 25, 50, 75, 95]).round(2))
# la maille réunie : le relevé au-dessus de la coupe, le pied neuf dessous
haut = P[I][:, :, 1].max(1) > COUPE; I = I[haut]; u = np.unique(I); z = -np.ones(len(P), int); z[u] = np.arange(len(u)); print('relevé gardé', len(I), 'triangles ; pied', len(Q), 'triangles,', len(V), 'points')
G_.remplace('grand_trunk_a', np.r_[P[u], V], np.r_[A['NORMAL'][u] / 127., Nn], np.r_[z[I], Q + len(u)], np.r_[A['COLOR_0'][u] / 255., col], np.r_[A['TEXCOORD_0'][u], np.full((len(V), 2), 32768)], {'pied': 1}); G_.sauve(sys.argv[1])
