# coudes.py <soldats.glb> : l'entaille au pli des coudes du blessé, refermée comme celle de Gaspard. Couché, un bras plié sur le ventre, on la voyait de près : un trou noir dans la manche. Une seule fois, le fichier s'en souvient.
import sys, os, json, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import Glb; from repasse import repasse, normales, nrm, ecrit
g = Glb(sys.argv[1]); X_ = g.J.setdefault('extras', {})
if X_.get('coudes'): sys.exit('coudes : déjà fait')
J = np.array(next(h for h in json.load(open(ICI + '/../../assets/reel/soldats.json'))['h'] if h['nom'] == 'Blesse')['j'], float); A, P, T = g.maille('Blesse_haut'); _, u = np.unique(np.round(P, 5), axis=0, return_inverse=True); u = u.ravel(); k = np.bincount(u)[:, None]; moyenne = lambda a: np.stack([np.bincount(u, a[:, i]) for i in range(3)], 1) / k
X = moyenne(P); t = u[T]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; Y = X.copy(); w = np.zeros((len(X), 1)); bras = np.array([6, 7, 12, 13]); I, S = A['_SI'].astype(int), A['_SW'].astype(float); W = (S * np.isin(I, bras)).sum(1) / S.sum(1); W = np.bincount(u, W) / k[:, 0]
for a in (7, 13): x = np.clip((np.linalg.norm(X - J[a], axis=1) - .05) / .05, 0, 1); v = ((1 - x * x * (3 - 2 * x)) * (W > .5))[:, None]; Y = repasse(Y, t, v); w = np.maximum(w, v)
N0 = A['NORMAL'].astype(float)[:, :3] / 127; n = normales(Y, t); n *= np.sign((n * nrm(moyenne(N0))).sum(1).mean()); l = np.minimum(w[u] * 1.5, 1); N = nrm(N0 * (1 - l) + n[u] * l); ecrit(g, 'Blesse_haut', P + (Y - X)[u], N)
C = A['COLOR_0'].copy(); m = w[u][:, 0] > .3; C[:, 0] = np.round(np.where(m, np.maximum(C[:, 0], 150), C[:, 0])); at = g._m('Blesse_haut')[0]['primitives'][0]['attributes']; at['COLOR_0'] = g._ajoute(C, 34962, g.J['accessors'][at['COLOR_0']]['type'], True)   # l'ombre du pli part avec lui
print('coudes du blessé :', int((w > .5).sum()), 'points, au plus', round(float(np.linalg.norm(Y - X, axis=1).max() * 1000)), 'mm'); X_['coudes'] = 1; g.sauve(sys.argv[1])
