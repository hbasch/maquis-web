# chaussettes.py <hommes_jeu.glb> : le bas du pantalon entre dans les chaussettes de laine (Weygand : le revers roulé sur le brodequin ; Boby : la culotte de golf et ses bas).
# Avant, le pantalon s'arrêtait en dents de scie juste au-dessus du revers et la laine passait au travers. Ici il est coupé net plus haut, puis continué par quelques rangs qui blousent et plongent dans la laine ;
# ces rangs suivent le mollet, comme la chaussette : rien ne s'ouvre quand on s'accroupit. Les rangs de laine cachés dessous sont retirés.
# Corrigé sur place, une seule fois (le fichier s'en souvient). À passer après poids.py, couture.py et echarpe.py.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
# coupe : où l'on tranche le pantalon ; haut : le rang de laine où il entre ; rangs : [hauteur, part du pantalon (1) ou de la laine (0), écart à la laine]
Q = {'Weygand': dict(coupe=.2115, haut=.186, rangs=[(.2015, .97, .001), (.1925, .66, .001), (.1865, .0, -.0015), (.1740, .0, -.0045)], os={1: 18, -1: 22}),
     'Boby': dict(coupe=.4010, haut=.3693, rangs=[(.3880, 1.0, .004), (.3745, .92, .004), (.3655, .52, .003), (.3630, .0, .002), (.3720, .0, -.005)], os={1: 18, -1: 22})}
g = Glb(sys.argv[1])
if g.J.get('extras', {}).get('chaussettes'): sys.exit('chaussettes déjà faites')
def pose(nom, A, P, F):   # remet une maille avec tous ses tableaux, dans leurs formats d'origine
    m, nd = g._m(nom); O = (P.min(0) + P.max(0)) / 2; S = float((P.max(0) - P.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); p = m['primitives'][0]; genre = {k: g.J['accessors'][i] for k, i in p['attributes'].items()}; A = {**A, 'POSITION': np.round((P - O) / S * 32767).astype('<i2')}
    p['attributes'] = {k: g._ajoute(A[k], 34962, genre[k]['type'], bool(genre[k].get('normalized'))) for k in p['attributes']}; p['indices'] = g._ajoute(F.reshape(-1).astype('<u2'), 34963, 'SCALAR')
for q, R in Q.items():
    A, L, _ = g.maille(q + '_chaussette'); B, P, F = g.maille(q + '_bas'); Y = L[:, 1].round(4); anneau = {}
    for cote in (1, -1):   # le rang de laine où le pantalon entre : son centre et son rayon à chaque angle
        k = np.where((L[:, 0] * cote > 0) & (np.abs(Y - R['haut']) < .0012))[0]; c = (L[k].min(0) + L[k].max(0)) / 2; d = L[k] - c; a = np.arctan2(d[:, 2], d[:, 0]); o = np.argsort(a); anneau[cote] = c, a[o], np.hypot(d[:, 0], d[:, 2])[o]
    y0 = R['coupe']; bas = P[:, 1] < y0; n = bas[F].sum(1); uv = B['TEXCOORD_0'].astype(float); garde = [tuple(f) for f in F[n == 0]]; X, coupes, segs, pente = [], {}, [], {}
    def coupe(i, j):   # le point où l'arête i-j traverse la coupe
        c = (min(i, j), max(i, j))
        if c not in coupes: coupes[c] = len(P) + len(coupes)
        return coupes[c]
    for f in F[(n == 1) | (n == 2)]:
        while bas[f[0]] or not bas[f[2]]: f = np.roll(f, 1)   # f[0] en haut, f[2] en bas
        d = np.linalg.lstsq(np.stack([P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]], 1), np.array([0, -1., 0]), rcond=None)[0]; e = np.stack([P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]], 1) @ d; pu = (np.stack([uv[f[1]] - uv[f[0]], uv[f[2]] - uv[f[0]]], 1) @ d) / max(np.linalg.norm(e), 1e-6)   # l'étoffe continue dans le même sens : combien l'image avance par mètre vers le bas
        if bas[f[1]]: a, b = coupe(f[0], f[1]), coupe(f[0], f[2]); garde.append((f[0], a, b)); segs.append((a, b))
        else: a, b = coupe(f[1], f[2]), coupe(f[0], f[2]); garde += [(f[0], f[1], a), (f[0], a, b)]; segs.append((a, b))
        for v in (a, b): pente.setdefault(v, []).append(pu)
    ar = np.array(list(coupes)); t = ((P[ar[:, 0], 1] - y0) / (P[ar[:, 0], 1] - P[ar[:, 1], 1]))[:, None]; mel = lambda V: V[ar[:, 0]] * (1 - t) + V[ar[:, 1]] * t
    C = mel(P); base = len(P); nc = len(C); Np = [P, C]; Nn = [B['NORMAL'].astype(float), mel(B['NORMAL'].astype(float))]; Nu = [uv, mel(uv)]; Nc = [B['COLOR_0'].astype(float), mel(B['COLOR_0'].astype(float))]; J, W = B['_SI'].astype(int), B['_SW'].astype(float); poids = []
    for (i, j), u in zip(ar, t[:, 0]):
        d = {}
        for v, w in ((i, 1 - u), (j, u)):
            for a, b in zip(J[v], W[v]): d[a] = d.get(a, 0) + b * w
        poids.append(d)
    cote = np.where(C[:, 0] > 0, 1, -1); ligne = C; cum = np.zeros(nc); pt = np.array([np.mean(pente[base + i], 0) for i in range(nc)]); poids_neufs = [poids]
    for r, (y, part, ecart) in enumerate(R['rangs']):
        N = np.zeros((nc, 3))
        for i in range(nc): c, a, ray = anneau[cote[i]]; d = C[i] - c; th = np.arctan2(d[2], d[0]); rl = np.interp(th, a, ray, period=2 * np.pi) + ecart; rp = np.hypot(d[0], d[2]); rr = rl + (rp - rl) * part; N[i] = c[0] + np.cos(th) * rr, y, c[2] + np.sin(th) * rr
        cum = cum + np.linalg.norm(N - ligne, axis=1); ligne = N; Np.append(N); Nu.append(Nu[1] + pt * cum[:, None]); o = Nc[1].copy(); o[:, 0] = 255 * (.80, .72, .42, .16, .10)[min(4, r + (len(R['rangs']) == 4))]; Nc.append(o); Nn.append(np.zeros((nc, 3))); u = (r + 1) / (len(R['rangs']) - 1)
        poids_neufs.append([{**{a: b * (1 - min(1, u)) for a, b in d.items()}, R['os'][s]: d.get(R['os'][s], 0) * (1 - min(1, u)) + 255 * min(1, u)} for d, s in zip(poids, cote)])
        for a, b in segs: a0, b0, a1, b1 = a + nc * r, b + nc * r, a + nc * (r + 1), b + nc * (r + 1); garde += [(a0, a1, b1), (a0, b1, b0)]
    G, P2, N2, U2, C2 = np.array(garde), np.concatenate(Np), np.concatenate(Nn), np.concatenate(Nu), np.concatenate(Nc); m = (P2[:, 1] > y0 - 1e-6) & (P2[:, 1] < y0 + .045); C2[m, 0] = np.maximum(C2[m, 0], 255 * (.78 + .15 * (P2[m, 1] - y0) / .045)); J2, W2 = np.zeros((len(P2), 4), int), np.zeros((len(P2), 4), int); J2[:base], W2[:base] = J, W
    for i, d in enumerate(d for r in poids_neufs for d in r): v = sorted(d.items(), key=lambda x: -x[1])[:4]; s = sum(b for _, b in v); w = np.round([b / s * 255 for _, b in v]).astype(int); w[0] += 255 - w.sum(); J2[base + i, :len(v)], W2[base + i, :len(v)] = [a if b else 0 for (a, _), b in zip(v, w)], w
    _, cle = np.unique(P2.round(5), axis=0, return_inverse=True); cle = cle.ravel(); fn = np.cross(P2[G[:, 1]] - P2[G[:, 0]], P2[G[:, 2]] - P2[G[:, 0]]); som = np.zeros((cle.max() + 1, 3)); [np.add.at(som, cle[G[:, i]], fn) for i in range(3)]; som /= np.maximum(np.linalg.norm(som, axis=1), 1e-9)[:, None]   # les normales des rangs neufs, lissées d'un rang à l'autre
    N2[base + nc:] = som[cle[base + nc:]] * 127; v = N2[base:base + nc] / 127 + som[cle[base:base + nc]]; N2[base:base + nc] = v / np.linalg.norm(v, axis=1)[:, None] * 127
    util = np.unique(G); ou = -np.ones(len(P2), int); ou[util] = np.arange(len(util)); fin = {'POSITION': None, 'NORMAL': np.round(N2).astype('i1'), 'TEXCOORD_0': np.round(U2).clip(0, 65535).astype('<u2'), 'COLOR_0': np.round(C2).clip(0, 255).astype('u1'), '_SI': J2.astype('u1'), '_SW': W2.astype('u1')}; pose(q + '_bas', {k: (None if v is None else v[util]) for k, v in fin.items()}, P2[util], ou[G])
    K = g.maille(q + '_chaussette')[2]; K = K[(L[:, 1][K] < R['haut'] + .0015).all(1)]; w = np.unique(K); ou = -np.ones(len(L), int); ou[w] = np.arange(len(w)); pose(q + '_chaussette', {k: v[w] for k, v in A.items()}, L[w], ou[K])   # la laine cachée sous le pantalon s'en va : elle ne peut plus passer au travers
    print(q, 'pantalon :', len(P), '->', len(util), 'points,', len(F), '->', len(G), 'triangles ;', nc, 'points de coupe ; laine :', len(L), '->', len(w), 'points')
g.J.setdefault('extras', {})['chaussettes'] = 1; g.sauve(sys.argv[1])
