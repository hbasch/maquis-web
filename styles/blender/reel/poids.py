# poids.py <hommes.glb> <sortie.glb> : là où un habit saute d'un os à l'autre, il passe maintenant de l'un à l'autre petit à petit.
#  - l'entrejambe des pantalons, le bas des vestes et des capotes : au milieu, un point ne suivait que les hanches et son voisin une cuisse ; accroupi, il en sortait une pointe ;
#  - les aisselles : un point suivait le buste et son voisin, à cinq centimètres, le bras ; le bras levé, il en sortait une lame de tissu plate et sombre. Le pli y est serré quand le bras pend : son ombre peinte et ses normales s'y adoucissent aussi, sinon la lame reste noire une fois le bras levé.
#  - les chemises rentrées : à la taille, chemise, pantalon et bretelles suivent les hanches comme la ceinture, chacun à sa place, la chemise dessous ; sinon elle ressort par-dessus dès qu'on s'assoit. La peau de l'épaule, cachée sous la chemise, est retirée.
#  - les pans de l'écharpe : décollés de la veste, dont les plis passaient au travers.
# Le fichier garde sa forme : seuls changent des nombres, à leur place. À passer après hommes_reel.py et soldats.py, une seule fois.
import sys, json, struct, numpy as np
b = bytearray(open(sys.argv[1], 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = 20 + n + 8; T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def vue(i):   # le tableau d'un accesseur, dans le fichier même
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype('<' + T[a['componentType']]); k = K[a['type']]; p = v.get('byteStride') or t.itemsize * k; return np.ndarray((a['count'], k), t, b, B + v.get('byteOffset', 0) + a.get('byteOffset', 0), (p, t.itemsize)), a.get('normalized')
place = {}
for q in J['nodes']:
    if 'mesh' in q: place[q['mesh']] = (np.array(q.get('scale', [1, 1, 1])), np.array(q.get('translation', [0, 0, 0])))
def points(i): P, q = vue(J['meshes'][i]['primitives'][0]['attributes']['POSITION']); return P.astype(float) / (32767. if q else 1) * place[i][0] + place[i][1]
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
noms = {m['name']: i for i, m in enumerate(J['meshes'])}; TAILLE = {}
def lies(i): p = J['meshes'][i]['primitives'][0]['attributes']; return vue(p['_SI'])[0], vue(p['_SW'])[0]
def range_(i, V): P, q = vue(J['meshes'][i]['primitives'][0]['attributes']['POSITION']); P[:] = np.round((V - place[i][1]) / place[i][0] * (32767. if q else 1)) if q else V
for n in [m[:-5] for m in noms if m.endswith('_cuir') and m[:-5] + '_haut' in noms and m[:-5] + '_bas' in noms]:   # qui porte une ceinture sur une chemise rentrée : son bas, son haut, son rayon tout autour
    C = points(noms[n + '_cuir']); S, Q = lies(noms[n + '_cuir']); H = points(noms[n + '_haut']); S1, Q1 = lies(noms[n + '_haut']); k = (C[:, 1] > .95) & (C[:, 1] < 1.12) & ((Q * (S == 0)).sum(1) > 252)
    if not k.any() or H[(Q1 * ((S1 > 5) & (S1 < 17))).sum(1) < 76][:, 1].min() < .95: continue
    C = C[k]; yb, yt = C[:, 1].min(), C[:, 1].max(); cz = C[:, 2].mean(); pol = lambda X, cz=cz: (np.arctan2(X[:, 0], X[:, 2] - cz), np.hypot(X[:, 0], X[:, 2] - cz)); c = C[np.abs(C[:, 1] - (yb + yt) / 2) > .01]; A, R = pol(c); o = np.argsort(A); rc = lambda a, A=A[o], R=R[o]: np.interp(a, A, R, period=2 * np.pi); TAILLE[n] = (yb, yt, cz, pol, rc)
    # le haut du pantalon se cache dans l'épaisseur de la ceinture, tout autour : devant il s'arrêtait dessous, derrière il s'en écartait de deux centimètres
    V = points(noms[n + '_bas']); a, r = pol(V); h = V[:, 1] > yb - .02; bord = np.linspace(-np.pi, np.pi, 25)[:-1]; ht = lambda a, T=[V[h & (np.abs(np.angle(np.exp(1j * (a - q)))) < .20), 1].max() for q in bord]: np.interp(a, bord, T, period=2 * np.pi)
    y1 = V[:, 1] + (yb + .022 - ht(a)) * ss(ht(a) - .065, ht(a) - .004, V[:, 1]); r1 = r + (rc(a) - .003 - r) * ss(yb - .075, yb + .004, y1); f = r1 / r; range_(noms[n + '_bas'], np.c_[V[:, 0] * f, y1, (V[:, 2] - cz) * f + cz]); print(n, 'pantalon monté dans la ceinture, au plus', round(float(np.abs(r1 - r).max()) * 1000), 'mm')
for n in [m[:-8] for m in noms if m.endswith('_foulard') and m[:-8] + '_haut' in noms]:   # les deux pans de l'écharpe, neuf rangs de sept points : ils tombaient dans l'encolure et frôlaient la veste. Tendus du tour de cou à la poitrine, un centimètre devant tout ce qu'ils couvrent
    V = points(noms[n + '_foulard']); A = J['meshes'][noms[n + '_foulard']]['primitives'][0]['attributes']; N, G = vue(A['NORMAL'])[0], vue(A['COLOR_0'])[0]; tr = np.concatenate([points(noms[n + k])[vue(J['meshes'][noms[n + k]]['primitives'][0]['indices'])[0].reshape(-1, 3).astype(int)] for k in ('_haut', '_peau')]); a, u, w = tr[:, 0], tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]; D = u[:, 0] * w[:, 1] - u[:, 1] * w[:, 0]; k = np.abs(D) > 1e-12; a, u, w, D = a[k], u[k], w[k], D[k]
    def devant(p): q = p - a; s = (q[:, 0] * w[:, 1] - q[:, 1] * w[:, 0]) / D; t = (u[:, 0] * q[:, 1] - u[:, 1] * q[:, 0]) / D; k = (s >= 0) & (t >= 0) & (s + t <= 1); return (a[k, 2] + s[k] * u[k, 2] + t[k] * w[k, 2]).max() if k.any() else 0
    for d in range(len(V) - 126, len(V), 63):
        o = d + np.lexsort((V[d:d + 63, 0], -np.round(V[d:d + 63, 1], 3))).reshape(9, 7); y = V[o[:, 0], 1]; assert np.abs(V[o, 1] - y[:, None]).max() < .002, 'pan inattendu'
        z = np.array([[devant(V[k]) for k in r] for r in o]) + .010; z[0], z[1] = .086, .096; z0 = z.copy()
        for _ in range(80): z[1:-1] = np.maximum(z[1:-1], (z[:-2] * (y[1:-1] - y[2:])[:, None] + z[2:] * (y[:-2] - y[1:-1])[:, None]) / (y[:-2] - y[2:])[:, None])
        for _ in range(3): z[:, 1:-1] = z[:, 1:-1] * .5 + (z[:, :-2] + z[:, 2:]) * .25
        z = np.maximum(z, z0) + .0035 * np.cos(np.arange(7) * 1.67 + np.arange(9)[:, None] * .4 + V[o[0, 3], 0] * 90) * (np.arange(9)[:, None] > 1); V[o, 2] = z; X = V[o]; m = np.cross(np.gradient(X, axis=1), -np.gradient(X, axis=0)); m /= np.linalg.norm(m, axis=2, keepdims=True); m *= np.sign(m[..., 2:]); N[o] = np.round(m * 127); G[o, 0] = np.array([60, 100, 165, 215, 235, 240, 240, 240, 235])[:, None]
    range_(noms[n + '_foulard'], V); print(n, 'pans de l’écharpe tendus')
for i, m in enumerate(J['meshes']):
    if m['name'].endswith('_peau'):   # sous un habit, la peau s'arrête au col : à l'épaule et à la poitrine, elle perçait le tissu dès que le bras bouge
        p = m['primitives'][0]; V = points(i); I = vue(p['indices'])[0].reshape(-1); A = I.astype(int).reshape(-1, 3); C = V[A].mean(1); k = (np.abs(C[:, 0]) > .11) & (np.abs(C[:, 0]) < .20) & (C[:, 1] > 1.15); h = noms.get(m['name'][:-5] + '_haut')
        if h is not None:   # cachée : le tissu est devant, à moins de six centimètres ; on garde cinq centimètres autour de ce qui se voit, pour qui regarde dans l'encolure
            tr = points(h)[vue(J['meshes'][h]['primitives'][0]['indices'])[0].reshape(-1, 3).astype(int)]; e1, e2 = tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]; nf = np.cross(V[A[:, 1]] - V[A[:, 0]], V[A[:, 2]] - V[A[:, 0]]); nf /= np.maximum(np.linalg.norm(nf, axis=1), 1e-12)[:, None]; buste = (np.abs(C[:, 0]) < .24) & (C[:, 1] > 1) & (C[:, 1] < 1.60); vus = buste & (C[:, 1] >= 1.52)
            for f in np.where(buste & ~vus)[0]:
                c = np.cross(nf[f], e2); q = (e1 * c).sum(1); r = np.where(np.abs(q) > 1e-12, 1 / np.where(np.abs(q) > 1e-12, q, 1), 0); s_ = C[f] - tr[:, 0]; u = (s_ * c).sum(1) * r; w = np.cross(s_, e1); v = (w @ nf[f]) * r; d = (e2 * w).sum(1) * r; vus[f] = not ((u >= 0) & (v >= 0) & (u + v <= 1) & (d > 1e-5) & (d < .06)).any()
            for f in np.where(buste & ~vus)[0]: k[f] |= not vus.any() or np.sqrt(((C[vus] - C[f]) ** 2).sum(1).min()) > .05
        k = np.where(k)[0]
        for j in (1, 2): I[k * 3 + j] = I[k * 3]
        print(m['name'], len(k), 'faces cachées retirées'); continue
    nom = m['name'].rsplit('_', 1)[0]; ta = TAILLE.get(nom)
    if not m['name'].endswith(('_haut', '_capote', '_bas') + (('_cuir',) if ta else ())): continue
    p = m['primitives'][0]; P, q = vue(p['attributes']['POSITION']); s, t = place[i]; V = P.astype(float) / (32767. if q else 1) * s + t; I = vue(p['indices'])[0].ravel().astype(int).reshape(-1, 3); SI, SW = vue(p['attributes']['_SI'])[0], vue(p['attributes']['_SW'])[0]
    _, g = np.unique(np.round(V * 4000).astype(int), axis=0, return_inverse=True); g = g.ravel(); N = g.max() + 1; W = np.zeros((N, 256)); c = np.bincount(g, minlength=N)
    for k in range(4): np.add.at(W, (g, SI[:, k].astype(int)), SW[:, k] / 255.)
    W /= c[:, None]; W0 = W.copy(); Y = np.zeros((N, 3)); Y[g] = V; E = np.unique(np.sort(g[np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]])], 1), axis=0); E = E[E[:, 0] != E[:, 1]]; d = np.maximum(np.bincount(E.ravel(), minlength=N), 1)[:, None]; x, y = np.abs(Y[:, 0]), Y[:, 1]
    def adoucit(W, f, tours):   # chaque point prend, selon f, la moyenne de ses voisins
        f = f[:, None]
        for _ in range(tours): r = np.zeros_like(W); np.add.at(r, E[:, 0], W[E[:, 1]]); np.add.at(r, E[:, 1], W[E[:, 0]]); W = W + f * .7 * (r / d - W)
        return W
    def aux_hanches(W, f): return W * (1 - f[:, None]) + np.eye(256)[0] * f[:, None]
    if m['name'].endswith('_bas'):
        if (x < .008).any(): bas = y[x < .008].min(); W = adoucit(W, ss(.15, .05, x) * ss(bas + .20, bas + .08, y) * ss(bas - .16, bas - .06, y), 45)   # bas : le point le plus bas de l'entrejambe ; sous une capote, il n'y a que deux jambes séparées
        if ta: W = aux_hanches(W, ss(ta[0] - .11, ta[0] - .015, y))
    elif m['name'].endswith('_cuir'): W = aux_hanches(W, ss(ta[1] + .11, ta[1] + .01, y) * (y > ta[0] - .03))   # le bas des bretelles
    else:
        bas = y.min()
        if bas < .95: W = adoucit(W, ss(.13, .05, x) * ss(bas + .20, bas + .11, y), 14)
        elif ta:   # la chemise rentrée passe derrière la ceinture, puis dans le pantalon ; pas le bout des manches, qui pend à la même hauteur
            yb, yt, cz, pol, rc = ta; tronc = W0[:, 6:17].sum(1) < .3; a, r = pol(Y); r1 = np.minimum(r, rc(a) - .008); V2 = points(noms[nom + '_bas']); a2, r2 = pol(V2)
            for k in np.where((y < yb + .030) & tronc)[0]: r1[k] = min(r1[k], np.median(r2[np.argsort((np.angle(np.exp(1j * (a2 - a[k]))) * .14) ** 2 + (V2[:, 1] - min(y[k], yb + .018)) ** 2)[:4]]) - .006)
            u = 1 + (r1 / r - 1) * ss(yt + .045, yt + .002, y) * tronc; range_(i, np.c_[Y[:, 0] * u, y, (Y[:, 2] - cz) * u + cz][g])
            k = np.where((V[I][:, :, 1] < yb - .03).all(1) & tronc[g[I]].all(1))[0]; I2 = vue(p['indices'])[0].reshape(-1); I2[k * 3 + 1] = I2[k * 3]; I2[k * 3 + 2] = I2[k * 3]; print(m['name'], int((u < .9999).sum()), 'points rentrés,', len(k), 'faces cachées retirées')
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
    if ta and m['name'].endswith('_haut'): W = aux_hanches(W, ss(yt + .11, yt + .01, y) * tronc)
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); u = np.round(w * 255).astype(int); u[:, 0] += 255 - u.sum(1); ch = np.abs(W - W0).sum(1) > .02
    for k in range(4): SI[:, k] = np.where(ch[g], o[g, k], SI[:, k]); SW[:, k] = np.where(ch[g], u[g, k], SW[:, k])
    e = lambda W: np.sort(np.abs(W[E[:, 0]] - W[E[:, 1]]).sum(1))[-20:].mean(); print(m['name'], len(V), 'points,', int(ch.sum()), 'adoucis ; les vingt plus grands sauts entre voisins', round(e(W0), 2), '->', round(e(W), 2))
open(sys.argv[2], 'wb').write(b)
