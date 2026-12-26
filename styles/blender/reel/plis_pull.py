# plis_pull.py <fin_casualsuit02.npz> [dossier] [Nom…] : la maille fine du pull pour Marcel et, sur le corps d'Émile, les mêmes plis (data/pull_*.npz, lus par plis_veste.py). gens.pkl vient de plis_gens.py.
import sys, os, pickle, numpy as np, types
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import plis; from scipy.spatial import cKDTree
fin = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.abspath(__file__)) + '/../data'; D = np.load(fin); habit = os.path.basename(fin)[4:-4].split('_')[0]; G = pickle.load(open('/tmp/drap/gens.pkl', 'rb')); F = D['F']; V = D['V'].astype(float); V1, F1, r1 = D['V1'].astype(float), D['F1'], D['r1'].astype(float); dep = r1 - V1
E = np.unique(np.sort(np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; C = [[*dict.fromkeys(f)] for f in F.tolist()]
def milieux(V): return np.concatenate([V, V[E].mean(1), np.array([V[c].mean(0) for c in C])])
d, ou = cKDTree(milieux(V)).query(V1); assert d.max() < 1e-4, d.max()
for nom in sys.argv[3:] or ('Marcel', 'Boby'):
    g = G[nom]; Vn, Fn, A, W = g['parts']['haut'][0]; Vn = np.asarray(Vn, float); assert len(Vn) == len(V) and all(list(a) == list(dict.fromkeys(b)) for a, b in zip(Fn, F.tolist()))
    p = types.SimpleNamespace(V=Vn, F=Fn, id0=g['id0']); avant = plis.tombe(p, habit, 'haut').V; X1 = milieux(Vn)[ou]
    UV = np.array([[c for c in u] + ([u[-1]] if len(u) == 3 else []) for u in g['uvf']['haut'][:len(Fn)]])
    np.savez_compressed(f'{out}/pull_{nom}.npz', V=Vn.astype('f4'), F=F.astype('i4'), UV=UV.astype('f4'), V1=X1.astype('f4'), F1=F1.astype('i4'), uv1=D['uv1'].astype('f4'), r1=(X1 + dep).astype('f4'), avant=avant.astype('f4'), J=np.asarray(g['J']).astype('f4'))
    print(nom, 'pli le plus fort', np.linalg.norm(dep, axis=1).max().round(3), 'm,', len(X1), 'points')
