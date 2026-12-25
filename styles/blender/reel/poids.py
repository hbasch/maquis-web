# poids.py <hommes.glb> <sortie.glb> : là où un habit saute d'un os à l'autre, il passe maintenant de l'un à l'autre petit à petit.
#  - l'entrejambe des pantalons, le bas des vestes et des capotes : au milieu, un point ne suivait que les hanches et son voisin une cuisse ; accroupi, il en sortait une pointe ;
#  - les aisselles : un point suivait le buste et son voisin, à cinq centimètres, le bras ; le bras levé, il en sortait une lame de tissu plate et sombre. Le pli y est serré quand le bras pend : son ombre peinte et ses normales s'y adoucissent aussi, sinon la lame reste noire une fois le bras levé.
#  - les chemises rentrées : leur bas suit la ceinture, et la peau de l'épaule, cachée dessous, est retirée.
# Les points ne bougent pas : seuls changent des nombres, à la même place dans le fichier. À passer après hommes_reel.py et soldats.py, une seule fois.
import sys, json, struct, numpy as np
b = bytearray(open(sys.argv[1], 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = 20 + n + 8; T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def vue(i):   # le tableau d'un accesseur, dans le fichier même
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype('<' + T[a['componentType']]); k = K[a['type']]; p = v.get('byteStride') or t.itemsize * k; return np.ndarray((a['count'], k), t, b, B + v.get('byteOffset', 0) + a.get('byteOffset', 0), (p, t.itemsize)), a.get('normalized')
place = {}
for q in J['nodes']:
    if 'mesh' in q: place[q['mesh']] = (np.array(q.get('scale', [1, 1, 1])), np.array(q.get('translation', [0, 0, 0])))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for i, m in enumerate(J['meshes']):
    if m['name'].endswith('_peau'):   # sous la chemise, la peau s'arrête au cou : à l'épaule, elle perçait le tissu quand le bras se lève
        p = m['primitives'][0]; P, q = vue(p['attributes']['POSITION']); s, t = place[i]; V = P.astype(float) / (32767. if q else 1) * s + t; I = vue(p['indices'])[0].reshape(-1); A = I.astype(int).reshape(-1, 3); C = V[A].mean(1); k = np.where((np.abs(C[:, 0]) > .11) & (np.abs(C[:, 0]) < .20) & (C[:, 1] > 1.15))[0]
        for j in (1, 2): I[k * 3 + j] = I[k * 3]
        print(m['name'], len(k), 'faces cachées retirées'); continue
    if not m['name'].endswith(('_haut', '_capote', '_bas')): continue
    p = m['primitives'][0]; P, q = vue(p['attributes']['POSITION']); s, t = place[i]; V = P.astype(float) / (32767. if q else 1) * s + t; I = vue(p['indices'])[0].ravel().astype(int).reshape(-1, 3); SI, SW = vue(p['attributes']['_SI'])[0], vue(p['attributes']['_SW'])[0]
    _, g = np.unique(np.round(V * 4000).astype(int), axis=0, return_inverse=True); g = g.ravel(); N = g.max() + 1; W = np.zeros((N, 256)); c = np.bincount(g, minlength=N)
    for k in range(4): np.add.at(W, (g, SI[:, k].astype(int)), SW[:, k] / 255.)
    W /= c[:, None]; W0 = W.copy(); Y = np.zeros((N, 3)); Y[g] = V; E = np.unique(np.sort(g[np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]])], 1), axis=0); E = E[E[:, 0] != E[:, 1]]; d = np.maximum(np.bincount(E.ravel(), minlength=N), 1)[:, None]; x, y = np.abs(Y[:, 0]), Y[:, 1]
    def adoucit(W, f, tours):   # chaque point prend, selon f, la moyenne de ses voisins
        f = f[:, None]
        for _ in range(tours): r = np.zeros_like(W); np.add.at(r, E[:, 0], W[E[:, 1]]); np.add.at(r, E[:, 1], W[E[:, 0]]); W = W + f * .7 * (r / d - W)
        return W
    if m['name'].endswith('_bas'):
        if (x < .008).any(): bas = y[x < .008].min(); W = adoucit(W, ss(.15, .05, x) * ss(bas + .20, bas + .08, y) * ss(bas - .16, bas - .06, y), 45)   # bas : le point le plus bas de l'entrejambe ; sous une capote, il n'y a que deux jambes séparées
    else:
        bas = y.min()
        if bas < .95: W = adoucit(W, ss(.13, .05, x) * ss(bas + .20, bas + .11, y), 14)
        else:   # une chemise rentrée : son bas suit le pantalon, point par point, sinon il passe devant la ceinture quand on se penche ; pas le bout des manches, qui pend à la même hauteur
            j = next(j for j, o in enumerate(J['meshes']) if o['name'] == m['name'].rsplit('_', 1)[0] + '_bas'); a = J['meshes'][j]['primitives'][0]['attributes']; P2, q2 = vue(a['POSITION']); V2 = P2.astype(float) / (32767. if q2 else 1) * place[j][0] + place[j][1]; S2, W2 = vue(a['_SI'])[0].astype(int), vue(a['_SW'])[0] / 255.
            for k in np.where((y < bas + .13) & (W0[:, 6:18].sum(1) < .3))[0]: n2 = np.argmin(((V2 - Y[k]) ** 2).sum(1)); w2 = np.zeros(256); np.add.at(w2, S2[n2], W2[n2]); t2 = ss(bas + .13, bas + .05, y[k]); W[k] = W[k] * (1 - t2) + w2 / w2.sum() * t2
        for B_ in (6, 12):   # le bras gauche, le bras droit
            r = W0[:, B_] + W0[:, B_ + 1]; e = (r > .04) & (r < .96)
            if not e.any(): continue
            f = (e & (y < y[e].max() - .10)).astype(float)
            for _ in range(5): h = f.copy(); np.maximum.at(h, E[:, 0], f[E[:, 1]] * .82); np.maximum.at(h, E[:, 1], f[E[:, 0]] * .82); f = h
            f *= ss(y[e].max() - .05, y[e].max() - .13, y); W = adoucit(W, f, 24)
            for nom, tours in (('NORMAL', 14), ('COLOR_0', 14)):
                C = vue(p['attributes'][nom])[0][:, :3 if nom == 'NORMAL' else 1]; M = np.zeros((N, C.shape[1])); np.add.at(M, g, C.astype(float)); M /= c[:, None]; M1 = adoucit(M, f, tours)
                if nom == 'NORMAL': M1 *= (np.linalg.norm(M, axis=1) / np.maximum(np.linalg.norm(M1, axis=1), 1e-6))[:, None]
                ici = (f > .02)[g]; C[ici] = np.round(M1[g[ici]]) if C.dtype.kind != 'f' else M1[g[ici]]
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); u = np.round(w * 255).astype(int); u[:, 0] += 255 - u.sum(1); ch = np.abs(W - W0).sum(1) > .02
    for k in range(4): SI[:, k] = np.where(ch[g], o[g, k], SI[:, k]); SW[:, k] = np.where(ch[g], u[g, k], SW[:, k])
    e = lambda W: np.sort(np.abs(W[E[:, 0]] - W[E[:, 1]]).sum(1))[-20:].mean(); print(m['name'], len(V), 'points,', int(ch.sum()), 'adoucis ; les vingt plus grands sauts entre voisins', round(e(W0), 2), '->', round(e(W), 2))
open(sys.argv[2], 'wb').write(b)
