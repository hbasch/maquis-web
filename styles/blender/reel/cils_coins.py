"""Le coin des yeux. La matière des cils (reel/peau.js) lit dans le bleu de COLOR_0 la hauteur au-dessus de la paupière ; au coin de l'œil, la dernière pointe n'avait pas de paupière sous elle, se croyait au ras du bord et restait pleine : un petit drapeau noir.
Cette hauteur devient au moins la longueur parcourue le long du cil depuis la paupière, moins les deux premiers millimètres ; aux deux coins seulement. Se relance sans dommage, après poids.py ou cils_courts.py : python3 blender/reel/cils_coins.py assets/reel/hommes_jeu.glb (puis meres.glb, soldats.glb)"""
import sys, os, numpy as np; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import *; from cils_courts import ecrit
f = sys.argv[1]; g = Glb(f)
for n in sorted(x[:-5] for x in g.noms() if x.endswith('_cils')):
    m, _ = g._m(n + '_cils'); A, P, F = g.maille(n + '_cils'); O = g.maille(n + '_oeil')[1]; h = A['COLOR_0'][:, 2].astype(float) / 255; P = P * 1000; O = O * 1000; u, i = np.unique(np.round(P, 2), axis=0, return_inverse=True); i = i.ravel(); E = np.unique(np.sort(np.concatenate([i[F[:, [0, 1]]], i[F[:, [1, 2]]], i[F[:, [2, 0]]]]), 1), axis=0); long = np.linalg.norm(u[E[:, 0]] - u[E[:, 1]], axis=1); n_ = len(u); r = np.zeros(n_)
    for s in (-1, 1): q = u[:, 0] * s > 0; c = O[O[:, 0] * s > 0]; c = (c.min(0) + c.max(0)) / 2; r[q] = np.linalg.norm(u[q] - c, axis=1); r[q] -= r[q].min()
    base = np.zeros(n_, bool)   # la paupière : dans chaque colonne de la bande, le point le plus près de l'œil
    for k in range(n_): v = np.abs(u[:, 0] - u[k, 0]) < 1.1; base[k] = r[k] <= r[v].min() + .25
    G = coo_matrix((np.r_[long, long], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n_, n_)).tocsr(); d = dijkstra(G, indices=np.where(base)[0], min_only=True); d = np.where(np.isfinite(d), d, 0)[i]; x = np.abs(P[:, 0]); coin = np.clip(np.maximum(x - x.max() + 3, x.min() + 2.5 - x), 0, 1); h2 = np.maximum(h, np.clip((d - 2) / 3, 0, 1) * coin); k = h2 > h + .02
    ecrit(g, m['primitives'][0]['attributes']['COLOR_0'], 2, np.round(h2 * 255).astype('u1')[:, None]); print(n, 'pointes reprises', int(k.sum()), [(round(float(abs(P[j, 0])), 1), round(float(d[j]), 1), round(float(h[j]), 2), round(float(h2[j]), 2)) for j in np.where(k)[0]][:8])
g.sauve(f)
