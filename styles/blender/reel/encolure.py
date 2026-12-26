# encolure.py <meres.glb> : sous le col de la mère de la cuisine d'ouvrier, le corsage s'arrêtait trop tôt.
# Le col est une pièce à part, posée par-dessus. Aux épaules il ne couvre l'encolure que de quelques millimètres : dès que l'épaule baisse, on voyait la peau par la fente, comme un trou.
# On double le corsage à cet endroit : la peau qui se trouve sous le col, recopiée en tissu un millimètre au-dessus d'elle, avec les mêmes os, donc jamais percée. Dans la fente on voit alors le corsage, à l'ombre du col.
# (Prolonger le tissu vers le cou a été essayé : il perçait le col.) Rien devant : l'échancrure reste ouverte. Une seule fois : le fichier s'en souvient. Après ceinture.py et lisiere.py.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
fichier, QUI = sys.argv[1], 'Odette'; g = Glb(fichier); CLE = 'encolure'
if g.J.get('extras', {}).get(CLE): sys.exit('déjà fait')
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); A, P, T = g.maille(QUI + '_haut'); u, prem, inv = np.unique(np.round(P / 2e-4).astype(int), axis=0, return_index=True, return_inverse=True); F = inv.ravel()[T]; X = P[prem]; l = np.arange(len(X))
while True:   # les pièces cousues ensemble
    m = l.copy(); q = np.min(l[F], 1); [np.minimum.at(m, F[:, k], q) for k in range(3)]; m = m[m]
    if (m == l).all(): break
    l = m
corps = np.bincount(l).argmax(); col = next(k for k in np.unique(l) if k != corps and X[l == k][:, 1].max() > 1.35 and np.ptp(X[l == k][:, 0]) > .12); C = X[l == col]; zc = (C[:, 2].min() + C[:, 2].max()) / 2 - .008
polaire = lambda Y: (np.degrees(np.arctan2(Y[:, 0], Y[:, 2] - zc)), np.hypot(Y[:, 0], Y[:, 2] - zc)); ac, rc = polaire(C)
def pli(a): d = np.abs((ac - a + 180) % 360 - 180) < 12; h = C[d][:, 1]; return rc[d][h > h.max() - .004].mean()   # où le col se retourne : au-delà, la peau est dessous
Ap, Pp, Tp = g.maille(QUI + '_peau'); a, r = polaire(Pp[Tp].mean(1)); t = Tp[[Pp[f][:, 1].mean() > 1.30 and abs(x) > 42 and y > pli(x) + .001 for f, x, y in zip(Tp, a, r)]]; k, t = np.unique(t, return_inverse=True); t = t.reshape(-1, 3)
Np = nrm(Ap['NORMAL'].astype(float)[:, :3]); Y = Pp[k] + Np[k] * .001; pres = np.array([((P[inv.ravel() >= 0] - y) ** 2).sum(1).argmin() for y in Y]); Q = np.concatenate([P, Y])
m, nd = g._m(QUI + '_haut'); p = m['primitives'][0]; genre = {n: g.J['accessors'][i] for n, i in p['attributes'].items()}; O = (Q.min(0) + Q.max(0)) / 2; S = float((Q.max(0) - Q.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist()
ombre = A['COLOR_0'][pres].copy(); ombre[:, 0] = np.minimum(ombre[:, 0], 80); fin = {n: np.concatenate([A[n], v.astype(A[n].dtype)]) for n, v in (('NORMAL', Ap['NORMAL'][k][:, :A['NORMAL'].shape[1]]), ('COLOR_0', ombre), ('_SI', Ap['_SI'][k]), ('_SW', Ap['_SW'][k]), ('TEXCOORD_0', A['TEXCOORD_0'][pres]))}; fin['POSITION'] = np.round((Q - O) / S * 32767).astype('<i2')
p['attributes'] = {n: g._ajoute(fin[n], 34962, genre[n]['type'], bool(genre[n].get('normalized'))) for n in p['attributes']}; p['indices'] = g._ajoute(np.concatenate([T, t + len(P)]).reshape(-1).astype('<u2'), 34963, 'SCALAR'); g.J.setdefault('extras', {})[CLE] = 1; print(len(Y), 'points,', len(t), 'triangles de doublure'); g.sauve(fichier)
