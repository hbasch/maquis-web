# repasse.py <hommes_jeu.glb> : repasse le tissu là où MakeHuman l'avait chiffonné. À l'entrejambe des pantalons d'Émile, de Paulo et du joueur, un repli gros comme un ongle montrait son envers : une tache noire, surtout au feu. Les genoux de Paulo avaient une pointe devant et un cran derrière.
# plis_veste.py s'en sert pour les coudes (COUDE). Une fois par fichier, après les plis et avant sangles.py.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def normales(X, T): n = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); return nrm(np.stack([np.bincount(T.ravel(), np.repeat(n[:, c], 3), len(X)) for c in range(3)], 1))
def repasse(X, T, w, bosse=0):
    """X : les points soudés ; T : les triangles ; w : la part de chaque point à repasser, de 0 à 1, en colonne ; bosse : aplatir aussi ce qui dépasse."""
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = e[e[:, 0] != e[:, 1]]; q = np.maximum(np.bincount(e.ravel(), minlength=len(X)), 1)[:, None]; Y = X.copy()
    moy = lambda Y: np.stack([np.bincount(e[:, 0], Y[e[:, 1], c], len(Y)) + np.bincount(e[:, 1], Y[e[:, 0], c], len(Y)) for c in range(3)], 1) / q - Y
    for _ in range(3):   # l'entaille est d'abord comblée : une surface très lissée passe au-dessus d'elle, et ce qui est plus creux qu'elle remonte
        L = Y.copy()
        for _ in range(30): L += moy(L) * .5 * (w > 0)
        n = normales(L, T) * np.sign((normales(Y, T) * nrm(Y - L)).sum(1).mean() or 1); h = ((Y - L) * n).sum(1); h -= np.median(h[w[:, 0] > .3]); Y += n * ((np.clip(-.0015 - h, 0, .02) - bosse * np.clip(h - .0015, 0, .02)) * w[:, 0])[:, None]
    for pas in [.5, -.52] * 24: Y += moy(Y) * pas * w   # un pas en avant, un en arrière : le creux s'efface sans que la manche maigrisse
    return Y
GENOU = .16   # plus grand, le genou devient un tube
def ecrit(g, nom, Q, N):   # range les points déplacés et leurs normales
    m, nd = g._m(nom); O = (Q.min(0) + Q.max(0)) / 2; S = float((Q.max(0) - Q.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); a = m['primitives'][0]['attributes']; ty = lambda k: (g.J['accessors'][a[k]]['type'], bool(g.J['accessors'][a[k]].get('normalized')))
    a['POSITION'] = g._ajoute(np.round((Q - O) / S * 32767).astype('<i2'), 34962, *ty('POSITION')); a['NORMAL'] = g._ajoute(np.round(N * 127).astype('i1'), 34962, *ty('NORMAL'))
def rouleaux(g):
    """Les manches retroussées de Baptiste : deux bouées autour du bras. Sur la photo de Robert et Boby, une manche roulée est une bande plate, trois épaisseurs de toile serrées contre l'avant-bras, un peu de travers. On ramène chaque bourrelet contre la manche, on l'aplatit, on le froisse."""
    import bpy; from mathutils import Vector; from mathutils.bvhtree import BVHTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    A, P, T = g.maille('Robert_haut'); J = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../data/pull_Robert.npz'))['J']; _, u = np.unique(np.round(P, 5), axis=0, return_inverse=True); u = u.ravel(); t = u[T]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]]]); l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (u.max() + 1,) * 2), directed=False)[1][u]; gros = np.bincount(l).argmax(); B = BVHTree.FromPolygons([tuple(p) for p in P.tolist()], [tuple(k) for k in T[l[T[:, 0]] == gros].tolist()]); Q = P.copy(); UV = A['TEXCOORD_0'].astype(float)
    for sg, a, b in ((1, 7, 8), (-1, 13, 14)):
        m = np.where((l != gros) & (P[:, 0] * sg > 0))[0]; o, ax = J[a], nrm(J[b] - J[a]); x_ = nrm(np.cross(ax, [0, 0, 1.])); y_ = np.cross(ax, x_); q = P[m] - o; s = q @ ax; x, y = q @ x_, q @ y_; f = np.arctan2(y, x); r = np.hypot(x, y)
        def manche(f, s):   # le rayon de la manche sous le bourrelet
            d = x_ * np.cos(f) + y_ * np.sin(f); h = B.ray_cast(Vector(o + ax * s + d * .10), Vector(-d), .10); return .10 - h[3] if h[0] else np.nan
        F = np.linspace(-np.pi, np.pi, 73)[:-1]; S = np.linspace(.015, .080, 8); R = np.array([[manche(a_, b_) for a_ in F] for b_ in S]); R = np.where(np.isnan(R), np.nanmedian(R), R); R = np.maximum(np.median(np.stack([np.roll(R, k, 1) for k in range(-3, 4)]), 0), .034)
        for _ in range(6): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
        i = np.clip((s - S[0]) / (S[1] - S[0]), 0, len(S) - 1.001); i0 = i.astype(int); w = i - i0; j = ((f + np.pi) / (2 * np.pi) * 72) % 72; j0 = j.astype(int); v = j - j0; lu = lambda i_: R[i_, j0] * (1 - v) + R[i_, (j0 + 1) % 72] * v; rm = lu(i0) * (1 - w) + lu(i0 + 1) * w
        k = np.where((l == gros) & (P[:, 0] * sg > .25))[0]; qk = P[k] - o; sk = qk @ ax; ok = (sk > .022) & (sk < .11); k, qk, sk = k[ok], qk[ok], sk[ok]; xk, yk = qk @ x_, qk @ y_; fk, rk = np.arctan2(yk, xk), np.hypot(xk, yk); ik = np.clip((sk - S[0]) / (S[1] - S[0]), 0, len(S) - 1.001); jk = ((fk + np.pi) / (2 * np.pi) * 72) % 72; mx = np.minimum(R[ik.astype(int), jk.astype(int)], R[ik.astype(int), (jk.astype(int) + 1) % 72]) - .0012; rk = np.minimum(rk, np.maximum(mx, .031)); sk = np.minimum(sk, .078); Q[k] = o + ax * sk[:, None] + (x_ * np.cos(fk)[:, None] + y_ * np.sin(fk)[:, None]) * rk[:, None]   # la manche, dessous, ne perce plus
        UV[m, 0] = (40 + 200 * (sg < 0) + np.abs(f) / np.pi * 165) / 2048 * 65535; UV[m, 1] = (100 + (s - .015) * 1000) / 2048 * 65535   # le bourrelet n'avait qu'un point de l'image ; il a maintenant sa bande, en haut à gauche, les deux moitiés du tour l'une sur l'autre
        G = np.linspace(-np.pi, np.pi, 25); haut = np.array([r[np.abs((f - g_ + np.pi) % (2 * np.pi) - np.pi) < .20].max() for g_ in G]); ho = np.interp(f, G, haut); lo = ho - .019   # le bourrelet tient entre lo et ho ; en dessous, la doublure
        n1 = np.sin(f * 3 + 1.3 * sg) * .5 + np.sin(f * 5 + 2.1) * .3 + np.sin(f * 9 + s * 60) * .2; ep = np.clip((r - lo) / .019, 0, 1); dans = np.clip((lo - r) / .02, 0, 1); r2 = rm + .0012 + ep * (.0062 + .0014 * n1) - dans * .010; r2 = np.maximum(r2, .0335)
        s2 = s + .0030 * np.sin(f + .7 * sg) + .0016 * n1 + (s - .056) * .10   # un peu de travers, un peu plus large qu'épais
        Q[m] = o + ax * s2[:, None] + (x_ * np.cos(f)[:, None] + y_ * np.sin(f)[:, None]) * r2[:, None]; print('manche', sg, 'le bourrelet dépassait de', (np.percentile((r - rm)[ep > .8], [10, 50, 90]) * 1000).round(1), 'mm, maintenant', (np.percentile((r2 - rm)[ep > .8], [10, 50, 90]) * 1000).round(1))
    X = np.stack([np.bincount(u, Q[:, c]) for c in range(3)], 1) / np.bincount(u)[:, None]; n = normales(X, t); N0 = A['NORMAL'].astype(float)[:, :3] / 127; X0 = np.stack([np.bincount(u, P[:, c]) for c in range(3)], 1) / np.bincount(u)[:, None]; k = l != gros; n *= np.sign((normales(X0, t)[u][k] * N0[k]).sum(1).mean()); N = np.where(k[:, None], n[u], N0); ecrit(g, 'Robert_haut', Q, N); at = g._m('Robert_haut')[0]['primitives'][0]['attributes']; at['TEXCOORD_0'] = g._ajoute(np.round(UV).astype('<u2'), 34962, 'VEC2', True)
if __name__ == '__main__':
    g = Glb(sys.argv[1]); X_ = g.J.setdefault('extras', {})
    if X_.get('entrejambe'): sys.exit('entrejambe : déjà fait')
    J = np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../data/pull_Susz.npz'))['J']   # les genoux de Paulo : une pointe devant, un cran derrière, comme un pantalon noué
    for nom, L in (('Boby', [(0, .80, .09, .07)]), ('Susz', [(.01, .87, .09, .07), (*J[18], GENOU), (*J[22], GENOU)]), ('Weygand', [(-.01, .82, .09, .07)])):
        A, P, T = g.maille(nom + '_bas'); _, u = np.unique(np.round(P, 5), axis=0, return_inverse=True); u = u.ravel(); k = np.bincount(u)[:, None]; moyenne = lambda a: np.stack([np.bincount(u, a[:, i]) for i in range(3)], 1) / k
        X = moyenne(P); t = u[T]; t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; Y = X.copy(); w = np.zeros((len(X), 1))
        for *c, r in L: x = np.clip((np.linalg.norm(X - np.array(c, float), axis=1) - r / 2) / (r / 2), 0, 1); v = (1 - x * x * (3 - 2 * x))[:, None]; Y = repasse(Y, t, v, 1); w = np.maximum(w, v)
        N0 = A['NORMAL'].astype(float)[:, :3] / 127; n = normales(Y, t); n *= np.sign((n * nrm(moyenne(N0))).sum(1).mean()); l = np.minimum(w[u] * 1.5, 1); N = nrm(N0 * (1 - l) + n[u] * l); Q = P + (Y - X)[u]
        ecrit(g, nom + '_bas', Q, N); print(nom, ':', int((w > .5).sum()), 'points, au plus', np.linalg.norm(Y - X, axis=1).max().round(4), 'm')
    rouleaux(g); X_['entrejambe'] = 1; g.sauve(sys.argv[1])
