"""Le drap calculé par drap_pantalon.py, remis dans le fichier du jeu : des carreaux serrés dans les plis, larges où le tissu est plat, l'ombre des plis recalculée.
python3 drap_pose.py <hommes_jeu.glb> <sortie.glb> <Nom=drap.npz>… [tol=.0006] [fin=.0055] [gros=.034]
Les images de relief (hab_*_n.webp) portaient les plis d'un jean serré : plis_effaces.py les a ôtés, une seule fois."""
import sys, os, numpy as np, bpy; from mathutils.bvhtree import BVHTree; from scipy.spatial import cKDTree
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import Glb; from drap_pantalon import souder, normales, couper, nrm, ss, poids; from ombre_visage import cosinus
CREUX = (.32, .0055)   # la force de l'ombre au fond d'un pli, et la profondeur (en mètres) où elle est entière
def aretes(t): e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); u, i, k = np.unique(np.sort(e, 1), axis=0, return_index=True, return_inverse=True); return u, i, k.ravel()
class Surface:   # la surface fine, lue par carreau du jeu et place dedans
    def __init__(s, X, N, t, par, bc): o = np.argsort(par, kind='stable'); s.X, s.N, s.t, s.inv = X, N, t[o], np.linalg.inv(bc[o]); p = par[o]; s.de = np.searchsorted(p, np.arange(p.max() + 2)); 
    def __call__(s, p, b):
        a, n = s.de[p], s.de[p + 1] - s.de[p]; assert (n > 0).all(); r = np.repeat(np.arange(len(p)), n); j = np.arange(n.sum()) - np.repeat(np.cumsum(n) - n, n) + np.repeat(a, n); l = np.einsum('ij,ijk->ik', b[r], s.inv[j]); m = np.nan_to_num(l.min(1), nan=-9, posinf=-9, neginf=-9); hi = np.flatnonzero(m == np.maximum.reduceat(m, np.cumsum(n) - n)[r])[::-1]; k = np.zeros(len(p), int); k[r[hi]] = hi; l = np.clip(l[k], 0, 1); l /= l.sum(1, keepdims=True); q = s.t[j[k]]
        return (s.X[q] * l[..., None]).sum(1), nrm((s.N[q] * l[..., None]).sum(1)), q, l
def arrondi(X, t, par, bc):   # chaque carreau en quatre, le milieu des côtés tiré vers la courbe
    N = normales(X, t); u, _, k = aretes(t); a, b = u.T; m = (X[a] + X[b]) / 2; pa, pb = m - N[a] * ((m - X[a]) * N[a]).sum(1)[:, None], m - N[b] * ((m - X[b]) * N[b]).sum(1)[:, None]; q = (k + len(X)).reshape(3, -1).T
    X = np.concatenate([X, .4 * m + .6 * (pa + pb) / 2]); return (X, *couper(X, t, par, bc, q))
def adapte(F, t, garde, tol, fin, gros, angle=.965):   # partage les côtés que le tissu quitte
    par, bc = garde.copy(), np.tile(np.eye(3), (len(t), 1, 1)); n = t.max() + 1; vp, vb = np.zeros(n, int), np.zeros((n, 3))
    for c in range(3): vp[t[:, c]] = par; vb[t[:, c]] = np.eye(3)[c]
    for tour in range(6):
        X, N, _, _ = F(vp, vb); u, i, k = aretes(t); tri, c = i % len(t), i // len(t); a, b = t[tri, c], t[tri, (c + 1) % 3]; p = par[tri]; ba, bb = bc[tri, c], bc[tri, (c + 1) % 3]; L = np.linalg.norm(X[a] - X[b], axis=1); d = np.zeros(len(u)); co = np.ones(len(u))
        for s in (.25, .5, .75): Y, M, _, _ = F(p, ba * (1 - s) + bb * s); h = X[a] * (1 - s) + X[b] * s; m = nrm(N[a] * (1 - s) + N[b] * s); d = np.maximum(d, np.abs(((Y - h) * M).sum(1))); co = np.minimum(co, (m * M).sum(1))
        z = (L > gros) | ((L > 2 * fin) & (d > tol)) | ((L > 2.4 * fin) & (co < angle))
        if not z.any(): break
        q = np.where(z, np.cumsum(z) - 1 + len(vp), -1)[k].reshape(3, -1).T; vp = np.concatenate([vp, p[z]]); vb = np.concatenate([vb, (ba[z] + bb[z]) / 2]); X2 = F(vp, vb)[0]; t, par, bc = couper(X2, t, par, bc, q)
    return t, par, bc, vp, vb
def habiller(g, nom, f, tol, fin, gros):
    A, P, T = g.maille(nom + '_bas'); assert not g.marque(nom + '_bas').get('drap'), nom + ' : déjà fait, repartir du fichier d’avant'; i0, inv, tw, garde = souder(P, T); D = np.load(f); assert int(D['nt']) == len(T), 'ce drap vient d’un autre fichier'; X, Z, t, par, bc, ti = (D[k] for k in ('X', 'Z', 't', 'par', 'bc', 'tient')); bas, taille, fend = (float(D[k]) for k in ('bas', 'taille', 'fend'))
    u, _, _ = aretes(t); dg = np.bincount(u.ravel(), minlength=len(Z))[:, None]
    for s in range(14): q = np.zeros_like(Z); np.add.at(q, u[:, 0], Z[u[:, 1]]); np.add.at(q, u[:, 1], Z[u[:, 0]]); Z = Z + (q / dg - Z) * (.5 if s % 2 == 0 else -.53) * (1 - ti)[:, None]   # les dents de scie du maillage s'effacent, les plis restent
    c = np.array([0, fend - .012, np.median(Z[(np.abs(Z[:, 0]) < .012) & (Z[:, 1] < fend + .05)][:, 2])]); k = ss(.085, .035, np.linalg.norm((Z - c) * [1, .8, .55], axis=1))[:, None] * (1 - ti)[:, None]   # l'entrejambe : quatre coutures s'y rejoignent, le drap s'y tasse en petits nœuds
    for s in range(60): q = np.zeros_like(Z); np.add.at(q, u[:, 0], Z[u[:, 1]]); np.add.at(q, u[:, 1], Z[u[:, 0]]); Z = Z + (q / dg - Z) * .5 * k
    for essai in range(8):   # deux nappes qui se sont traversées : on les détend jusqu'à ce qu'elles ne se croisent plus
        k = np.zeros(len(Z)); b_ = BVHTree.FromPolygons(Z.tolist(), t.tolist()); x = np.array(b_.overlap(b_), int).reshape(-1, 2); a, b = t[x[:, 0]], t[x[:, 1]]; x = x[(x[:, 0] < x[:, 1]) & ~(a[:, :, None] == b[:, None, :]).any((1, 2)) & (np.minimum(ti[a].min(1), ti[b].min(1)) < .5)]
        if not len(x): break
        k[t[x.ravel()].ravel()] = 1; k0 = int(k.sum())
        for s in range(3): q = np.zeros_like(k); np.maximum.at(q, u[:, 0], k[u[:, 1]]); np.maximum.at(q, u[:, 1], k[u[:, 0]]); k = np.maximum(k, q * .8)
        for s in range(25): q = np.zeros_like(Z); np.add.at(q, u[:, 0], Z[u[:, 1]]); np.add.at(q, u[:, 1], Z[u[:, 0]]); Z = Z + (q / dg - Z) * .5 * (k * (1 - ti))[:, None]
        print('  nappes croisées', len(x), 'carreaux', k0, 'points')
    # sous la veste : le pantalon reste dedans
    H = [g.maille(nom + m)[1:] for m in ('_haut',)]; bh = BVHTree.FromPolygons(H[0][0].tolist(), H[0][1].tolist()); hb = H[0][0][:, 1].min(); pousse = np.zeros(len(Z))
    for i in np.where((Z[:, 1] > hb - .01) & (ti < .999))[0] if hb < taille - .10 else []:   # une chemise rentrée dans le pantalon ne le pousse pas
        o = np.array([.35 * Z[i, 0], Z[i, 1], X[:, 2].mean() * .0 + .0]); d = Z[i] - o; r = np.linalg.norm(d); d /= r; h = bh.ray_cast(o.tolist(), d.tolist(), .5)
        if h[0] is not None and h[3] < r + .004: Z[i] = o + d * max(h[3] - .004, r - .03); pousse[i] = 1
    k = pousse.copy()
    for s in range(5): q = np.zeros_like(k); np.maximum.at(q, u[:, 0], k[u[:, 1]]); np.maximum.at(q, u[:, 1], k[u[:, 0]]); k = np.maximum(k, q * .85)
    for s in range(12): q = np.zeros_like(Z); np.add.at(q, u[:, 0], Z[u[:, 1]]); np.add.at(q, u[:, 1], Z[u[:, 0]]); Z = Z + (q / dg - Z) * .5 * (k * (1 - ti))[:, None]   # sans cela, la marque du bord de la veste
    Xf, tf, pf, bf = arrondi(Z, t, par, bc); Nf = normales(Xf, tf); F = Surface(Xf, Nf, tf, pf, bf); t2, p2, b2, vp, vb = adapte(F, tw, garde, tol, fin, gros); V, N, _, _ = F(vp, vb)
    # les poids suivent la place du pli, et non le fil d'où il vient : deux plis l'un sur l'autre bougent ensemble et ne se traversent pas
    G = Surface(X, normales(X, t), t, par, bc); X_, _, q, l = G(vp, vb); Wm = (D['W'][q] * l[..., None]).sum(1); tv = (ti[q] * l).sum(1); W = np.zeros_like(Wm); cote = np.where(X_[:, 0] > 0, 1, -1)
    for sg in (1, -1):
        k = (X[:, 0] * sg > -.004); i = np.where(cote == sg)[0]; e, j = cKDTree(X[k] * [1, 1.6, 1]).query(V[i] * [1, 1.6, 1], k=10); w = 1 / (e + .003) ** 2; W[i] = (D['W'][k][j] * w[..., None]).sum(1) / w.sum(1)[:, None]
    u, _, _ = aretes(t2); dg = np.maximum(np.bincount(u.ravel(), minlength=len(V)), 1)[:, None]; tv = tv[:, None]
    for s in range(6): c = np.zeros_like(W); np.add.at(c, u[:, 0], W[u[:, 1]]); np.add.at(c, u[:, 1], W[u[:, 0]]); W = .5 * W + .5 * c / dg
    W = Wm * tv + W * (1 - tv); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); wq = np.round(w * 255).astype(int); wq[:, 0] += 255 - wq.sum(1)
    # l'ombre des plis : d'abord leur creux, à l'échelle de deux centimètres, puis ce que chaque point voit du ciel
    u, _, _ = aretes(t); dg_ = np.bincount(u.ravel(), minlength=len(Z))[:, None]; Q = Z.copy()
    for s in range(22): q_ = np.zeros_like(Q); np.add.at(q_, u[:, 0], Q[u[:, 1]]); np.add.at(q_, u[:, 1], Q[u[:, 0]]); Q = Q + (q_ / dg_ - Q) * .6
    creux = (((Z - Q) * normales(Z, t)).sum(1)[q] * l).sum(1); u, _, _ = aretes(t2)
    B = [BVHTree.FromPolygons(Z.tolist(), t.tolist())] + [BVHTree.FromPolygons(b.tolist(), c.tolist()) for m in ('haut', 'cuir', 'chaussette') if f'{nom}_{m}' in g.noms() for _, b, c in [g.maille(f'{nom}_{m}')]]; R = cosinus(56); al = np.random.default_rng(1).uniform(0, 6.283, len(V)); r = np.zeros(len(V)); loin = .16
    for i, (p, z) in enumerate(zip(V, N)):
        x = nrm(np.cross(z, [0, 1, 0] if abs(z[1]) < .9 else [1, 0, 0])); y = np.cross(z, x); c, s = np.cos(al[i]), np.sin(al[i]); d = R @ np.stack([x * c + y * s, y * c - x * s, z]); o_ = (p + z * .0025).tolist()
        for q_ in d.tolist(): r[i] += min((min(1, h[3] / loin) ** 1.5 for b in B for h in [b.ray_cast(o_, q_, loin)] if h[0] is not None), default=1)
    r /= len(R); c = np.zeros_like(r); np.add.at(c, u[:, 0], r[u[:, 1]]); np.add.at(c, u[:, 1], r[u[:, 0]]); r = .5 * r + .5 * c / dg[:, 0]
    # les points du jeu : un par endroit et par place dans l'image
    uv = A['TEXCOORD_0'][:, :2].astype(float); c3 = np.arange(3); U = np.round(np.einsum('tcv,tvk->tck', b2, uv[T[p2]])).astype(int); C = np.einsum('tcv,tvk->tck', b2, A['COLOR_0'][T[p2]].astype(float)); k = np.c_[t2.ravel(), U.reshape(-1, 2)]; k, ix, iv = np.unique(k, axis=0, return_index=True, return_inverse=True); vi = k[:, 0]; col = C.reshape(-1, C.shape[2])[ix] / 255; av = A['COLOR_0'][:, 0] / 255.; neuf = r[vi]; m = V[vi, 1] < min(hb, fend + .1)
    a_, b_ = np.percentile(neuf[m], [8, 80]); c_, d_ = np.percentile(av[(P[:, 1] < min(hb, fend + .1))], [8, 80]); x = np.clip(c_ + (neuf - a_) * min(1.15, (d_ - c_) / max(b_ - a_, .02)), .05, 1); x = np.clip(x * (1 - CREUX[0] * ss(.0001, CREUX[1], -creux[vi]) + .10 * ss(.0005, .004, creux[vi])), .05, 1); f_ = tv[vi, 0] * (V[vi, 1] > fend); col[:, 0] = np.where(f_ > 0, col[:, 0] * f_ + x * (1 - f_), x)
    Fj = iv.reshape(-1, 3); g.remplace(nom + '_bas', V[vi], N[vi], Fj, col, uv=k[:, 1:], extras={'drap': 1}); at = g._m(nom + '_bas')[0]['primitives'][0]['attributes']; at['_SI'] = g._ajoute(np.where(wq > 0, o, 0)[vi].astype('u1'), 34962, 'VEC4'); at['_SW'] = g._ajoute(wq[vi].astype('u1'), 34962, 'VEC4', True)
    print(nom, 'jeu', len(P), len(T), '->', len(vi), len(Fj), 'sous la veste', int(pousse.sum()), 'ombre', np.percentile(av, [5, 50, 95]).round(2), '->', np.percentile(col[:, 0], [5, 50, 95]).round(2), 'creux (mm)', (np.percentile(creux, [2, 10, 50, 90, 98]) * 1000).round(1))
if __name__ == '__main__':
    import time; ar = [a for a in sys.argv[1:] if not a.startswith(('tol=', 'fin=', 'gros='))]; o = dict(a.split('=') for a in sys.argv[1:] if a.startswith(('tol=', 'fin=', 'gros='))); g = Glb(ar[0])
    for a in ar[2:]: n, f = a.split('='); z = time.time(); habiller(g, n, f, float(o.get('tol', .0006)), float(o.get('fin', .0055)), float(o.get('gros', .034))); print('  ', round(time.time() - z, 1), 's')
    g.sauve(ar[1])
