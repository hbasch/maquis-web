# genoux.py <hommes_jeu.glb> : le creux du genou des pantalons.
# Le tissu simulé y gardait un rebord presque plat, large de trois centimètres. Dès que le genou plie d'une dizaine de degrés, et il plie toujours un peu, ce rebord se retournait : un trait noir derrière chaque genou.
# Les points du rebord sont détendus vers leurs voisins jusqu'à ce que rien ne se retourne avant une trentaine de degrés, sans bouger de plus de neuf millimètres. Corrigé sur place, une seule fois (le fichier s'en souvient). À passer après plis_veste.py.
import sys, os, math, json, struct, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb, TYPES, LARGE
g = Glb(sys.argv[1])
if g.J.get('extras', {}).get('genoux'): sys.exit('genoux déjà faits')
def vue(i):   # le tableau d'un accesseur, dans le fichier même
    a = g.J['accessors'][i]; v = g.J['bufferViews'][a['bufferView']]; t = np.dtype('<' + TYPES[a['componentType']]); k = LARGE[a['type']]
    return np.ndarray((a['count'], k), t, g.B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * k, t.itemsize))
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-15); face = lambda V, F: np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
for nom in g.noms():
    if not nom.endswith('_bas'): continue
    A, P, T = g.maille(nom); I = A['_SI'].astype(int); W = A['_SW'].astype(float); W /= W.sum(1, keepdims=True) + 1e-9; u, inv = np.unique(np.round(P * 5000).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); n = len(u); nb = np.bincount(inv)
    Q = np.stack([np.bincount(inv, P[:, k]) for k in range(3)], 1) / nb[:, None]; F = inv[T]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; Q0 = Q.copy(); w = {c: np.bincount(inv, (W * (I == c)).sum(1)) / nb for c in (18, 22)}
    E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); dg = np.maximum(np.bincount(E.ravel(), minlength=n), 1)[:, None]; bouge = np.zeros(n, bool); avant = apres = 0
    def vois(V): s = np.zeros_like(V); np.add.at(s, E[:, 0], V[E[:, 1]]); np.add.at(s, E[:, 1], V[E[:, 0]]); return s / dg
    for tour in range(80):
        n0 = nrm(face(Q, F)); vn = np.zeros_like(Q); [np.add.at(vn, F[:, k], n0) for k in range(3)]; vn = nrm(vn); mal = np.zeros(n)
        for c, x in ((18, .15), (22, -.15)):
            m = (w[c] > .02) & (w[c] < .98) & (Q[:, 1] > .38) & (Q[:, 1] < .60)
            if not m.any(): continue
            z = np.median(Q[m][:, 2]); p0 = np.array([np.median(Q[m][:, 0]), .50, z]); zone = m[F].any(1) & (Q[F][:, :, 2].mean(1) < z + .01)
            for a in (10, 18, 28):
                t = math.radians(a); R = np.array([[1, 0, 0], [0, math.cos(t), -math.sin(t)], [0, math.sin(t), math.cos(t)]]); tourne = lambda V, o: V + ((V - o) @ R.T + o - V) * w[c][:, None]; q = tourne(Q, p0); r = (nrm(face(q, F)) * nrm(tourne(vn, 0))[F].mean(1)).sum(1); b = zone & (r < .15); [np.add.at(mal, F[b][:, k], 1.) for k in range(3)]
        if tour == 0: avant = int((mal > 0).sum())
        apres = int((mal > 0).sum())
        if not apres: break
        k = np.clip(mal, 0, 1)[:, None]; k = np.maximum(k, .6 * vois(k)); Q = Q + (vois(Q) - Q) * k * .5; d = Q - Q0; l = np.linalg.norm(d, axis=1, keepdims=True); Q = Q0 + d * np.minimum(1, .009 / np.maximum(l, 1e-9)); bouge |= k[:, 0] > 0   # jamais plus de neuf millimètres
    if avant:
        d = Q - Q0; m, nd = g._m(nom); at = m['primitives'][0]['attributes']; p = vue(at['POSITION']); S = np.array(nd.get('scale', [1, 1, 1])); O = np.array(nd.get('translation', [0, 0, 0])); q = np.iinfo(p.dtype).max if g.J['accessors'][at['POSITION']].get('normalized') else 1
        k = bouge[inv]; p[k] = np.round((P[k] + d[inv][k] - O) / S * q).astype(p.dtype)
        fn = face(Q, F); vn = np.zeros_like(Q); [np.add.at(vn, F[:, j], fn) for j in range(3)]; vn = nrm(vn); N = vue(at['NORMAL']); N[k, :3] = np.round(vn[inv][k] * (127 if N.dtype == np.int8 else 32767 if N.dtype == np.int16 else 1)).astype(N.dtype)
        print(nom, 'points retournés', avant, '->', apres, ', bougés', int(bouge.sum()), ', au plus', round(float(np.linalg.norm(d, axis=1).max()) * 1000, 1), 'mm')
g.J.setdefault('extras', {})['genoux'] = 1; g.sauve(sys.argv[1])
