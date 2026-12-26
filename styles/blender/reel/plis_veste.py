# plis_veste.py <hommes_jeu.glb> [veste.npz] : la veste du joueur, qu'on a sous les yeux toute la partie, avec les plis d'un drap qui a vécu.
# Son dos était lisse : le tissu n'avait que trois centimètres de trop, tenus par l'ourlet. Il est retombé avec plis_tombe.py, plus ample, plus long à la taille, après que l'homme s'est penché, tourné et a tendu les bras :
#   plis_tombe.py Weygand haut veste.npz nivo=2 tend=20 comp=4 cis=2 plie=1 masse=.5 soi=0 q=5 n=50 pli=28 gel=1 coude=8 coude2=22 manche=.06 dos=25 ourlet=.4 long=.02 lt=.10 large=.18 taille=.06 omo=.10 tord=-14 avant=30
#   FIN=1 LISSE=9 FER=12 SEUIL=.45 AMP=1.8 MAILLE=14 AOD=.10 plis_cuit.py casualsuit05 <dossier> m_bas.npz,bas veste.npz,haut : l'image garde les petits plis, fin_casualsuit05.npz la maille.
#   CREUX=1 NOIR=.55 plis_compose.py casualsuit05 <dossier>. Sans creuser les plis ni assombrir leur fond, la lumière douce de la neige les efface.
# Ici les grands plis passent dans la maille, affinée une fois. Les retouches faites depuis (aisselles, poids, couleurs) sont gardées. Corrigé sur place, une seule fois (le fichier s'en souvient). À passer après ourlet.py.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
ICI = os.path.dirname(os.path.abspath(__file__)); NOM = 'Weygand_haut'; g = Glb(sys.argv[1]); D = np.load(sys.argv[2] if len(sys.argv) > 2 else ICI + '/../data/veste.npz')
if g.J.get('extras', {}).get('veste'): sys.exit('veste déjà faite')
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def normales(P, F):   # par angle, comme Blender
    n = np.zeros_like(P)
    for k in range(4): a, b, c = P[F[:, k]], P[F[:, (k + 1) % 4]], P[F[:, k - 1]]; u, v = nrm(b - a), nrm(c - a); np.add.at(n, F[:, k], nrm(np.cross(b - a, c - a)) * np.arccos(np.clip((u * v).sum(1), -1, 1))[:, None])
    return nrm(n)
V, F, V1, F1, r1, avant = (D[k].astype(float if D[k].dtype.kind == 'f' else int) for k in ('V', 'F', 'V1', 'F1', 'r1', 'avant')); UV, uv1 = D['UV'].astype(float), D['uv1'].astype(float); n0 = len(V)
A, P, T = g.maille(NOM); assert len(T) == 2 * len(F), 'une autre veste'
# chaque point du fichier : son point d'origine, reconnu à sa place dans l'image et au corps
coins = np.c_[F.ravel(), UV.reshape(-1, 2)]; uv = A['TEXCOORD_0'] / 65535.; orig = np.zeros(len(P), int)
for i in range(len(P)): d = np.abs(coins[:, 1] - uv[i, 0]) + np.abs(1 - coins[:, 2] - uv[i, 1]); c = coins[d < d.min() + .0015, 0].astype(int); orig[i] = c[np.argmin(((avant[c] - P[i]) ** 2).sum(1))]
ec = np.linalg.norm(P - avant[orig], axis=1); print('points', len(P), 'retrouvés', len(np.unique(orig)), 'sur', n0, 'écart', ec.max().round(4)); assert ec.max() < .03
def range_(a): s = np.zeros((n0, a.shape[1])); k = np.zeros(n0); np.add.at(s, orig, a); np.add.at(k, orig, 1); return s / np.maximum(k, 1)[:, None], k > 0
# les points de la maille fine : ceux d'avant, puis les milieux ; ce que chacun doit à ceux d'avant
part = np.zeros((len(V1), n0), 'f4'); part[np.arange(n0), np.arange(n0)] = 1; from scipy.spatial import cKDTree
E = np.unique(np.sort(np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; C = np.array([[*dict.fromkeys(f)] + [-1] * (4 - len(set(f))) for f in F.tolist()]); k3 = (C < 0).any(1)
mil = np.concatenate([V[E].mean(1), np.where(k3[:, None], V[np.maximum(C, 0)][:, :3].mean(1), V[np.maximum(C, 0)].mean(1))]); d, ou = cKDTree(mil).query(V1[n0:]); assert d.max() < 1e-4, d.max()
for i, m in enumerate(ou):
    if m < len(E): part[n0 + i, E[m]] = .5
    else: c = C[m - len(E)]; c = c[c >= 0]; part[n0 + i, c] = 1 / len(c)
# les plis, dans le repère de chaque point ; le tissu est tombé plus près du corps : on garde les plis, pas l'amaigrissement
N1 = normales(V1, F1); dep = r1 - V1; l = (dep * N1).sum(1); e = np.concatenate([F1[:, [i, (i + 1) % 4]] for i in range(4)]); q = np.bincount(e.ravel(), minlength=len(V1)).astype(float)
for _ in range(64): l = .4 * l + .6 * (np.bincount(e[:, 0], l[e[:, 1]], len(l)) + np.bincount(e[:, 1], l[e[:, 0]], len(l))) / q
neuf = V1 + dep - N1 * np.minimum(l, 0)[:, None]
off, vu = range_(P - avant[orig]); assert vu.all() or print('points sans image :', int((~vu).sum())) is None; X = neuf + part @ off
# les retouches des normales, des couleurs et des poids suivent
F0 = F; No, _ = range_(A['NORMAL'].astype(float) / 127); dn = nrm(No) - normales(avant + off, F0); dn[~vu] = 0; N = nrm(normales(X, F1) + part @ dn); col, _ = range_(A['COLOR_0'].astype(float)); col[~vu] = 255; W = np.zeros((len(P), 256)); np.add.at(W, (np.arange(len(P))[:, None], A['_SI'].astype(int)), A['_SW'].astype(float)); W, _ = range_(W)
for v in np.where(~vu)[0]: W[v] = W[np.argmin(((avant + (~vu)[:, None] * 9 - avant[v]) ** 2).sum(1))]
W1 = part @ W; o4 = np.argsort(-W1, 1)[:, :4]; w4 = np.take_along_axis(W1, o4, 1); w4 = np.round(w4 / w4.sum(1, keepdims=True) * 255).astype(int); w4[:, 0] += 255 - w4.sum(1); o4[w4 == 0] = 0
# un point par place dans l'image
cle = np.c_[F1.reshape(-1), np.round(uv1.reshape(-1, 2) * 8192).astype(int)]; u, prem, inv = np.unique(cle, axis=0, return_index=True, return_inverse=True); inv = inv.ravel().reshape(-1, 4); s = u[:, 0]; u2 = uv1.reshape(-1, 2)[prem]; tri = np.concatenate([inv[:, [0, 1, 2]], inv[:, [0, 2, 3]]]); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
sens = np.sign((np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]) * A['NORMAL'][T[:, 0]]).sum(1).mean()); sens1 = np.sign((np.cross(X[s][tri[:, 1]] - X[s][tri[:, 0]], X[s][tri[:, 2]] - X[s][tri[:, 0]]) * N[s][tri[:, 0]]).sum(1).mean()); tri = tri if sens == sens1 else tri[:, ::-1]
fin = {'POSITION': None, 'NORMAL': np.round(N[s] * 127).astype('i1'), 'TEXCOORD_0': np.round(np.c_[u2[:, 0], 1 - u2[:, 1]] * 65535).clip(0, 65535).astype('<u2'), 'COLOR_0': np.round((part @ col)[s]).clip(0, 255).astype('u1'), '_SI': o4[s].astype('u1'), '_SW': w4[s].astype('u1')}
m, nd = g._m(NOM); Y = X[s]; O = (Y.min(0) + Y.max(0)) / 2; S = float((Y.max(0) - Y.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); p = m['primitives'][0]; genre = {k: g.J['accessors'][i] for k, i in p['attributes'].items()}; fin['POSITION'] = np.round((Y - O) / S * 32767).astype('<i2')
p['attributes'] = {k: g._ajoute(fin[k], 34962, genre[k]['type'], bool(genre[k].get('normalized'))) for k in p['attributes']}; p['indices'] = g._ajoute(tri.reshape(-1).astype('<u2'), 34963, 'SCALAR'); g.J.setdefault('extras', {})['veste'] = 1; g.sauve(sys.argv[1])
print('veste :', len(P), '->', len(s), 'points,', len(T), '->', len(tri), 'triangles ; pli le plus fort', np.linalg.norm(X[:n0] - avant - off, axis=1).max().round(3), 'm')
