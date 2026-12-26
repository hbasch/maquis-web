# epaules.py <hommes_jeu.glb> [Nom …] : la manche tendue de l'épaule au poignet, et le creux de l'aisselle enjambé, pour les sept habits.
# Une manche tombe de la pointe de l'épaule. Moulée sur le bras, elle montrait l'épaule en boule et le bras maigre dessous : la carrure d'un lutteur, sous un pull qui aurait dû la cacher.
# Le jeu baisse maintenant l'épaule quand le bras pend et répartit la vrille du bras (pas.js, epaules ; hommes.js, Vrille). Ici on part de ces poses-là (data/poses_bras.npz, relevées par outils/poses_bras.js), bras le long du corps, debout et en marche :
#   tend  : le long du bras, le tissu va droit d'une bosse à l'autre. Il ne fait que s'écarter du corps, jamais y entrer.
#   creux : devant et derrière l'aisselle, il passe par-dessus le pli au lieu d'y descendre.
# Le déplacement est ramené au repos et gardé par la maille. Une seule fois par habit, après sangles.py et avant les images (coutures.py, froisse.py).
import sys, os, json, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import Glb
REGL = {'Marcel': (.9, .8, .40), 'Boby': (.9, .8, .40), 'Leon': (.8, .7, .40), 'Weygand': (.7, .5, .40), 'Robert': (.6, .6, .30), 'Inconnu': (.7, .6, .40), 'Susz': (.7, .6, .40)}   # part tendue, part du creux, où finit la manche (mètres depuis l'épaule)
POSES = ('attendre0', 'attendre2', 'marcher0', 'marcher2'); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def poids(A, P, J):   # comme partage() de hommes.js : un poids du bras devient deux poids, selon la place entre l'épaule et le coude
    I = A['_SI'].astype(int); S = A['_SW'].astype(float); S /= S.sum(1, keepdims=True); n = len(P); F = np.zeros((n, 33)); np.add.at(F, (np.repeat(np.arange(n), 4), I.ravel()), S.ravel())
    for k, (a, b) in enumerate(((6, 7), (12, 13))): d = J[b] - J[a]; t = 2 * np.clip((P - J[a]) @ d / (d @ d), 0, 1); w = F[:, a].copy(); F[:, 29 + 2 * k] = w * np.maximum(0, 1 - t); F[:, 30 + 2 * k] = w * (1 - np.abs(1 - t)); F[:, a] = w * np.maximum(0, t - 1)
    o = np.argsort(-F, 1); np.put_along_axis(F, o[:, 4:], 0, 1); return F / F.sum(1, keepdims=True)
def normales(X, T, n): f = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); return nrm(np.stack([sum(np.bincount(T[:, k], f[:, c], n) for k in range(3)) for c in range(3)], 1))
def morceaux(T, n):   # le morceau de chaque point
    l = np.arange(n)
    while True:
        m = l.copy(); q = np.min(l[T], 1)
        for k in range(3): np.minimum.at(m, T[:, k], q)
        m = m[m]
        if (m == l).all(): return l
        l = m
def droit(t, r):   # le fil tendu par-dessus un profil
    h = []
    for i in range(len(t)):
        while len(h) > 1 and (r[h[-1]] - r[h[-2]]) * (t[i] - t[h[-2]]) <= (r[i] - r[h[-2]]) * (t[h[-1]] - t[h[-2]]): h.pop()
        h.append(i)
    return np.interp(t, t[h], r[h])
def tend(X, W, J, M, k, fin, K):
    a, b, m, s = ((6, 7, 8, 1), (12, 13, 14, -1))[k]; j = lambda o, q: M[o][:, :3] @ J[q] + M[o][:, 3]; S, E, H = j(a, a), j(b, b), j(m, m); a1, a2 = E - S, H - E; L1 = np.linalg.norm(a1); a1, a2 = nrm(a1), nrm(a2); w = W[:, [a, b, 29 + 2 * k, 30 + 2 * k]].sum(1)
    e1 = M[2][:, :3] @ np.array([s, 0, 0.]); e1 = nrm(e1 - a1 * (e1 @ a1)); v = np.cross(a1, a2); q = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); e2 = (np.eye(3) + q + q @ q / (1 + a1 @ a2)) @ e1   # e : le côté opposé au buste, le même le long de l'avant-bras
    av = (X - E) @ nrm(a1 + a2) > 0; O, ax, e = (np.where(av[:, None], p, q) for p, q in ((E, S), (a2, a1), (e2, e1))); Y = X - O; h = (Y * ax).sum(1); R = Y - h[:, None] * ax; r = np.linalg.norm(R, axis=1); t = np.where(av, L1 + np.maximum(h, 0), np.minimum(h, L1)); ph = np.arctan2((R * np.cross(ax, e)).sum(1), (R * e).sum(1))
    nb, nt, t0 = 32, 44, -.03; tb = np.linspace(t0, fin, nt); G = np.full((nb, nt), np.nan); ok = (w > .5) & (t > t0 - .01) & (t < fin + .01); np.fmax.at(G, (np.round((ph[ok] + np.pi) / (2 * np.pi) * nb).astype(int) % nb, np.clip(np.round((t[ok] - t0) / (fin - t0) * (nt - 1)).astype(int), 0, nt - 1)), r[ok])   # le rayon de la manche, par tranche et par secteur
    for g in G: q = ~np.isnan(g); g[:] = np.interp(tb, tb[q], g[q]) if q.sum() > 4 else np.nan
    q = ~np.isnan(G[:, 0]); G = np.stack([np.interp(np.arange(nb), np.flatnonzero(q), G[q, c], period=nb) for c in range(nt)], 1); G = sum(np.roll(G, d, 0) * c for d, c in ((-2, .1), (-1, .2), (0, .4), (1, .2), (2, .1))); G[:, 1:-1] = .25 * G[:, :-2] + .5 * G[:, 1:-1] + .25 * G[:, 2:]; D = np.maximum(0, np.array([droit(tb, g) for g in G]) - G)
    for _ in range(4): D = .25 * np.roll(D, 1, 0) + .5 * D + .25 * np.roll(D, -1, 0); D[:, 1:-1] = .25 * D[:, :-2] + .5 * D[:, 1:-1] + .25 * D[:, 2:]
    fp = (ph + np.pi) / (2 * np.pi) * nb; i = np.floor(fp).astype(int); u = fp - i; ft = np.clip((t - t0) / (fin - t0) * (nt - 1), 0, nt - 1.001); c = ft.astype(int); v = ft - c; q = lambda i, c: D[i % nb, c]; d = (1 - u) * ((1 - v) * q(i, c) + v * q(i, c + 1)) + u * ((1 - v) * q(i + 1, c) + v * q(i + 1, c + 1))
    cote = 1 - (1 - ss(-1, -.1, np.cos(ph))) * ss(.16, .08, t); return R / (r[:, None] + 1e-9) * (d * K * cote * ss(.25, .75, w) * ss(t0, t0 + .05, t) * ss(fin + .004, fin - .03, t))[:, None], D.max()   # contre le buste, en haut, rien : c'est l'aisselle
def creux(U, T, e, J, M, n=140, lim=.022):
    nn = len(U); deg = np.maximum(1, np.bincount(e.ravel(), minlength=nn)); mk = np.zeros(nn); Rt = M[2][:, :3]; U0 = U.copy()
    for a in (6, 12): q = (U - (M[a][:, :3] @ J[a] + M[a][:, 3])) @ Rt; mk = np.maximum(mk, ss(.15, .08, np.hypot(q[:, 0] * 1.2, (q[:, 1] + .05) * .8)))
    for _ in range(n): S = np.stack([np.bincount(e[:, 0], U[e[:, 1], c], nn) + np.bincount(e[:, 1], U[e[:, 0], c], nn) for c in range(3)], 1) / deg[:, None]; N = normales(U, T, nn); U = U + N * (np.maximum(0, ((S - U) * N).sum(1)) * mk * .8)[:, None]
    D = U - U0; l = np.linalg.norm(D, axis=1); return D * (np.minimum(l, lim) / (l + 1e-9))[:, None], l.max()
def proche(A, B, n=2000): return np.concatenate([(lambda d: np.c_[d.argmin(1), np.sqrt(d.min(1))])(((A[i:i + n, None] - B[None]) ** 2).sum(-1)) for i in range(0, len(A), n)])   # le point de B le plus proche de chaque point de A, et sa distance
def epaules(g, nom, J, PO):
    A, P, T = g.maille(nom + '_haut'); W = poids(A, P, J); K, C, fin = REGL[nom]; _, u, inv = np.unique(np.round(P, 5), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F = inv[T]; n = len(u); l = morceaux(F, n); gros = l == np.bincount(l).argmax(); som = np.zeros((n, 3)); Tg = F[gros[F[:, 0]]]
    e = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); e = e[e[:, 0] != e[:, 1]]; eg = e[gros[e[:, 0]]]; V, Wv = P[u], W[u]; dit = []
    for p in POSES:
        M = PO[f'{nom}_{p}'].astype(float); L = np.einsum('nb,bij->nij', Wv, M); X = np.einsum('nij,nj->ni', L[:, :, :3], V) + L[:, :, 3]; d = np.zeros((n, 3))
        for k in (0, 1): q, m = tend(X, Wv, J, M, k, fin, K); d += q; dit.append(m)
        c, m = creux(X + d, Tg, eg, J, M); som += np.linalg.solve(L[:, :, :3] + 1e-3 * np.eye(3), (d + C * c)[..., None])[..., 0] / len(POSES); dit.append(m)
    deg = np.maximum(1, np.bincount(eg.ravel(), minlength=n))[:, None]
    for _ in range(3): som = np.where(gros[:, None], .5 * som + .5 * np.stack([np.bincount(eg[:, 0], som[eg[:, 1], c], n) + np.bincount(eg[:, 1], som[eg[:, 0], c], n) for c in range(3)], 1) / deg, som)
    if (~gros).any(): b = np.flatnonzero(gros); som[~gros] = som[b[proche(V[~gros], V[b])[:, 0].astype(int)]]   # poches, boutons, manches roulées : ils suivent la toile qui les porte
    B = g.maille(nom + '_cuir')[1]; B = B[B[:, 1] > J[2][1] + .05]
    if len(B): som *= ss(.010, .035, proche(V, B)[:, 1])[:, None]; dit_ = f' ; {len(B)} points de bretelles épargnés'   # sous les bretelles, la chemise reste écrasée
    else: dit_ = ''
    n0, n1 = normales(V, F, n)[inv], normales(V + som, F, n)[inv]; Q = P + som[inv]; N = nrm(A['NORMAL'].astype(float)[:, :3] / 127 + n1 - n0); m, nd = g._m(nom + '_haut'); a = m['primitives'][0]['attributes']; ty = lambda k: (g.J['accessors'][a[k]]['type'], bool(g.J['accessors'][a[k]].get('normalized')))
    O = (Q.min(0) + Q.max(0)) / 2; S = float((Q.max(0) - Q.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); a['POSITION'] = g._ajoute(np.round((Q - O) / S * 32767).astype('<i2'), 34962, *ty('POSITION')); a['NORMAL'] = g._ajoute(np.round(N * 127).astype('i1'), 34962, *ty('NORMAL'))
    d = np.linalg.norm(som, axis=1) * 1000; print(nom, 'manche tendue de', round(float(max(dit[0::3] + dit[1::3]) * 1000)), 'mm au plus, creux', round(float(max(dit[2::3]) * 1000)), 'mm ; points déplacés de plus de 2 mm :', int((d > 2).sum()), 'sur', n, ', au plus', round(float(d.max())), 'mm' + dit_)
if __name__ == '__main__':
    g = Glb(sys.argv[1]); H = {h['nom']: np.array(h['j'], float) for h in json.load(open(ICI + '/../../assets/reel/hommes_jeu.json'))['h']}; PO = np.load(ICI + '/../data/poses_bras.npz')
    for nom in sys.argv[2:] or REGL:
        if g.J.get('extras', {}).get('epaules_' + nom): print(nom, ': déjà fait'); continue
        epaules(g, nom, H[nom], PO); g.J.setdefault('extras', {})['epaules_' + nom] = 1
    g.sauve(sys.argv[1])
