"""Les coiffes des camarades, en vraie laine et en vrai feutre, d'après les photos du C3 : le béret de l'homme de droite à la porte de la ferme, la casquette et le chapeau du groupe devant la baraque.
Le béret et la casquette sont taillés à plat, enfoncés sur la tête puis lâchés : ce sont eux qui font leurs plis. Les chapeaux gardent leur forme exacte, lissée.
Même coiffe, même place, même couleur qu'avant : seule la matière change. Usage, une seule fois : python3 blender/reel/coiffes.py assets/reel/hommes_jeu.glb"""
import sys, math, os, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import *; from scipy.spatial import cKDTree; from scipy.interpolate import CubicSpline
# où elle se pose : le centre de l'ouverture, le haut, ses demi-axes (relevés sur les premières coiffes)
REPERE = {'Robert': ((-.002, 1.642, .057), (.15, .97, -.17), (.0765, .1055)), 'Marcel': ((.002, 1.682, .058), (-.15, .97, -.17), (.0735, .1045)), 'Susz': ((0, 1.749, .048), (0, 1, .1), (.090, .106))}
def unit(v): v = np.asarray(v, float); return v / np.linalg.norm(v)
def repere(n): o, h, ab = REPERE[n]; y = unit(h); z = unit(np.array([0, 0, 1.]) - y * y[2]); return np.array(o, float), np.stack([np.cross(y, z), y, z]), ab   # lignes : sa gauche, le haut, l'avant
class Tete:
    """Le crâne et ses cheveux courts, en rayon autour d'un centre : ce contre quoi le tissu s'arrête."""
    def __init__(s, g, n, o, B, ep=.0035):
        V = np.concatenate([g.maille(n + '_visage')[1], g.maille(n + '_cheveux')[1]]); V = (V - o) @ B.T; s.c = np.array([0, -.010, 0]); V = V[V[:, 1] > -.075] - s.c; r = np.linalg.norm(V, axis=1); s.k = cKDTree(V / r[:, None]); G = 48; th = (np.arange(G) + .5) / G * math.pi; ph = np.arange(2 * G) / G * math.pi
        D = np.stack([np.sin(th)[:, None] * np.sin(ph)[None], np.repeat(np.cos(th)[:, None], 2 * G, 1), np.sin(th)[:, None] * np.cos(ph)[None]], -1); d, i = s.k.query(D.reshape(-1, 3), k=10); m = np.where(d < .14, r[i], 0); R = np.where(m.max(1) > 0, np.sort(m, 1)[:, -3], .06).reshape(G, 2 * G)
        for _ in range(2): R = (R * 2 + np.roll(R, 1, 1) + np.roll(R, -1, 1) + np.vstack([R[:1], R[:-1]]) + np.vstack([R[1:], R[-1:]])) / 6
        s.R, s.G, s.ep = R, G, ep
    def pousse(s, X):   # les points entrés dans la tête ressortent
        q = X - s.c; r = np.linalg.norm(q, axis=-1); u = q / np.maximum(r, 1e-9)[..., None]; a = np.arccos(np.clip(u[..., 1], -1, 1)) / math.pi * s.G - .5; b = np.arctan2(u[..., 0], u[..., 2]) / math.pi * s.G % (2 * s.G); i = np.clip(np.floor(a).astype(int), 0, s.G - 2); f = np.clip(a - i, 0, 1); j = np.floor(b).astype(int) % (2 * s.G); h = b - np.floor(b); j1 = (j + 1) % (2 * s.G)
        R = (s.R[i, j] * (1 - h) + s.R[i, j1] * h) * (1 - f) + (s.R[i + 1, j] * (1 - h) + s.R[i + 1, j1] * h) * f + s.ep; d = np.maximum(0, R - r); return u * d[..., None], d > 0
def tombe(X, L0, w, tete, but=None, temps=2.6, mets=.7, tire=(0, 0, 0), t_tire=(.5, 1.5), plie=.012, soi=.0055, amorti=3., pas=1 / 1000, foule=1e-5, graine=0, bas=(0, -1, 0)):
    """X : la grille [méridien, tour, 3], du bord de l'ouverture au sommet ; L0 : la même, taillée à plat, qui donne les longueurs ; w : 0 où la main tient. Retourne la grille retombée."""
    M, K = X.shape[:2]; X = X.copy(); X0 = X.copy(); V = np.zeros_like(X); w = np.broadcast_to(w, (M, K)).astype(float); lots = []
    def lot(di, dj, raide, dur):   # tous les fils (i, j)-(i+di, j+dj), en paquets qui ne partagent aucun point
        for a in range(2 * di if di else 1):
            for b in (range(2 * abs(dj)) if not di else range(1)):
                I = np.arange(a, M - di, 2 * di) if di else np.arange(M); J = np.arange(K); 
                if di: I = np.concatenate([np.arange(a + u, M - di, 2 * di) for u in range(1)])
                else: J = J[(J // abs(dj)) % 2 == b % 2] if b < 2 else J[:0]
                if not len(I) or not len(J): continue
                ia, ja = np.meshgrid(I, J, indexing='ij'); ib, jb = ia + di, (ja + dj) % K; l = np.linalg.norm(L0[ia, ja] - L0[ib, jb], axis=-1); lots.append((ia, ja, ib, jb, l, raide, dur))
    lot(1, 0, 0, 0); lot(0, 1, 0, 0); lot(1, 1, 2e-6, 0); lot(1, -1, 2e-6, 0); lot(2, 0, plie * 1e-4, 1); lot(0, 2, plie * 1e-4, 1); lot(4, 0, plie * 3e-4, 1); lot(0, 4, plie * 3e-4, 1)
    for q in (8, 16): lot(q, 0, foule * q, 1); lot(0, q, foule * q, 1)   # le foulage : une laine épaisse et moulée ne fait que de grands plis mous
    n = int(temps / pas); P = None; r = np.random.default_rng(int(graine)); br = r.normal(size=X.shape) * .0004; X += br * w[..., None]; plat = L0.reshape(-1, 3)
    for k in range(n):
        t = k * pas; g = np.array(bas, float) * 9.8 + (np.array(tire, float) if t_tire[0] < t < t_tire[1] else 0); V = (V + g * pas) * math.exp(-amorti * pas); Q = X.copy(); X = X + V * pas * w[..., None]
        if but is not None: u = min(1, t / mets); u = u * u * (3 - 2 * u); X = np.where(w[..., None] > 0, X, X0 + (but - X0) * u)
        for ia, ja, ib, jb, l, c, dur in lots:
            d = X[ia, ja] - X[ib, jb]; e = np.maximum(np.linalg.norm(d, axis=-1), 1e-9); C = e - l
            if dur: C = np.minimum(C, 0)   # on peut l'étirer, pas la casser en deux
            wa, wb = w[ia, ja], w[ib, jb]; s = wa + wb; f = np.where(s > 0, C / np.maximum(s + c / pas ** 2 * 1e-3, 1e-9), 0) / e; X[ia, ja] -= d * (f * wa)[..., None]; X[ib, jb] += d * (f * wb)[..., None]
        if soi and k % 12 == 0: q = X.reshape(-1, 3); P = cKDTree(q).query_pairs(soi * 1.3, output_type='ndarray'); P = P[np.linalg.norm(plat[P[:, 0]] - plat[P[:, 1]], axis=1) > soi * 2.2] if len(P) else P
        if soi and P is not None and len(P):
            q = X.reshape(-1, 3); W = w.reshape(-1); d = q[P[:, 0]] - q[P[:, 1]]; e = np.maximum(np.linalg.norm(d, axis=1), 1e-9); f = np.maximum(0, soi - e) / e * .5; dd = d * f[:, None]
            for ax in range(3): q[:, ax] += (np.bincount(P[:, 0], dd[:, ax], len(q)) - np.bincount(P[:, 1], dd[:, ax], len(q))) * W
            X = q.reshape(M, K, 3)
        d, m = tete.pousse(X); X = X + d * (w > 0)[..., None]; V = (X - Q) / pas; V[m] *= .995 if t < t_tire[1] else .92   # elle glisse tant qu'on la tire, puis elle accroche
    return X
def fermee(M, K, i0=0): return np.array([[i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j] for i in range(i0, M - 1) for j in range(K)])
def tri(Q): return np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
def normales(P, F): n = np.zeros_like(P); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); [np.add.at(n, F[:, i], f) for i in range(3)]; return n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
def doux(X, k=1, f=.5):   # un repassage léger de la grille, l'ouverture tenue
    for _ in range(k): m = (np.roll(X, 1, 1) + np.roll(X, -1, 1)) / 2; v = X.copy(); v[1:-1] = (X[:-2] + X[2:]) / 2; Y = X * (1 - f) + (m + v) / 2 * f; Y[0] = X[0]; X = Y
    return X
def meridien(l, n):   # une ligne brisée, en n points à distance égale, coins arrondis
    l = np.array(l, float)
    for _ in range(3): l = np.concatenate([l[:1], *[np.stack([a * .75 + b * .25, a * .25 + b * .75]) for a, b in zip(l[:-1], l[1:])], l[-1:]])
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(l, axis=0), axis=1))]); return np.stack([np.interp(np.linspace(0, d[-1], n), d, l[:, q]) for q in range(l.shape[1])], 1)
def beret(g, n, sg, M=48, K=128, u0=.012, u1=.036, chute=.022, trop=1.035, foule=3e-3, graine=1, cote=100, temps=1.6, tire=.30):
    """La laine foulée garde la forme qu'on lui donne : serrée d'un côté, elle déborde et tombe de l'autre, vers l'oreille. La forme est posée, taillée un rien trop large (trop), puis lâchée."""
    o, B, (a, b) = repere(n); T = Tete(g, n, o, B); an = np.arange(K) / K * 2 * math.pi; S, C = np.sin(an), np.cos(an); vers = math.radians(cote) * sg; f = (.5 + .5 * np.cos(an - vers)) ** 1.5; u = u0 + u1 * f; ch = chute * f ** 1.4
    e = np.stack([(a + .0035) * S, 0 * S, (b + .0035) * C], -1); d = e / np.linalg.norm(e, axis=1)[:, None]; haut = .092; X = np.zeros((M, K, 3)); ct = np.array([sg * .006, 0, -.004])
    for j in range(K):   # du bord de l'ouverture, dessous, autour du bourrelet, puis par-dessus le crâne
        r = np.linalg.norm(e[j]); R = r + u[j]; h = -ch[j]; y = lambda q: haut * (1 - q ** 2.3) ** .62; l = [(r, 0), (r + u[j] * .55, h * .75 - .003), (R - .004, h - .003), (R + .003, h + .009), (R + .001, h + .020), (R - .006, h + .034)]; L = [((1 - t) * (R - .006) + 0, h + .034 + (haut - h - .034) * (1 - (1 - t) ** 2.2)) for t in np.linspace(.14, 1, 9)]
        q = meridien([*l, *L[:-1], (.004, haut)], M); X[:, j] = d[j] * q[:, :1] + [0, 1, 0] * q[:, 1:2] + ct * np.clip(q[:, 1:2] / haut, 0, 1)
    d, _ = T.pousse(X[1:]); X[1:] += d; L0 = X * trop; w = np.ones((M, K)); w[0] = 0; X = tombe(X, L0, w, T, temps=temps, graine=graine, foule=foule, amorti=6, bas=unit(B @ [0, -1, 0] + np.array([sg * tire, 0, -.10]))); X = doux(X, 2); return o, B, X, T
def casquette(g, n, M=50, K=136, trop=1.0, foule=.02, graine=2, temps=1.2, avance=.049, pans=.013, dos=.006, haut=.076, front=.80, large=1.45, mou=.28):
    """La casquette plate de la photo du groupe : le drap vient de l'avant se coucher sur la visière, déborde un peu sur les côtés, et s'affaisse sur le crâne. La visière est une plaque raide, au bord arrondi."""
    o, B, (a, b) = repere(n); T = Tete(g, n, o, B); an = np.arange(K) / K * 2 * math.pi; S, C = np.sin(an), np.cos(an); a += .003; b += .003; lim = 1.02   # la visière va de -58 à 58 degrés
    e = np.stack([a * S, 0 * S, b * C], -1); d = e / np.linalg.norm(e, axis=1)[:, None]; an = (an + math.pi) % (2 * math.pi) - math.pi; cl = lambda l: np.clip(np.cos(np.clip(np.abs(an) / l, 0, 1) * math.pi / 2), 0, 1); dev = cl(lim); drap = cl(large); sort = avance * dev ** .62; X = np.zeros((M, K, 3)); w = np.ones((M, K))
    dessus = lambda c, t: -.010 - .013 * max(c, 0) ** .7 * t ** 1.3   # le dessus de la visière, t : de la tête au bord
    for j in range(K):   # le tour de tête, le bourrelet des côtés ou la visière, puis le dessus
        r = np.linalg.norm(e[j]); u = pans * (.5 - .5 * math.cos(2 * an[j])) + dos * max(0, -math.cos(an[j])); q = min(1, drap[j] * 1.35); q = q * q * (3 - 2 * q); x = r + u + (avance * front - u) * drap[j] ** 1.15; y = .015 * (1 - q) + (dessus(dev[j], min(1, (x - r) / max(sort[j], 1e-6))) + .0035) * q
        l = [(r, -.014 * (1 - q) - .010 * q), (r + .001, .001 * (1 - q) - .011 * q), (r + (x - r) * .6, y - .003 * (1 - q) - .001 * q), (x - .001, y - .001), (x + .0025, y + .005), (x + .0005, y + .012)]; L = [((x + .0005) * (1 - t), y + .012 + (haut - y - .012) * (1 - (1 - t) ** (2.1 - .35 * q))) for t in np.linspace(.12, 1, 10)]
        z = meridien([*l, *L[:-1], (.004, haut)], M); X[:, j] = d[j] * z[:, :1] + [0, 1, 0] * z[:, 1:2]; k = int(np.argmax(z[:, 0])); w[:k + 1 if q > .5 else 7, j] = 0
    D, _ = T.pousse(X); X[7:] += D[7:]; Z = doux(X, 2); L0 = X * trop; X = tombe(X, L0, w, T, temps=temps, graine=graine, foule=foule, amorti=6, bas=unit(B @ [0, -1, 0] + np.array([0, 0, .12]))); X = doux(X, 3) * mou + Z * (1 - mou)   # un drap doublé : il ne s'affaisse qu'un peu
    # la visière : dessus, tranche ronde, dessous
    N = 56; ts = np.linspace(-lim, lim, N); V = []; ep = .0048
    for t in ts:
        c = math.cos(abs(t) / lim * math.pi / 2); p = np.array([a * math.sin(t), 0, b * math.cos(t)]); r = np.linalg.norm(p); dd = p / r; so = avance * max(c, 0) ** .62; f = lambda v: np.array([r + so * v, dessus(c, v)]); L = [f(v) for v in np.linspace(0, 1, 9)]
        for k in range(1, 6): h = k / 6 * math.pi; L.append(f(1) + [math.sin(h) * ep / 2, -ep / 2 + math.cos(h) * ep / 2])
        L += [f(v) - [0, ep] for v in np.linspace(1, 0, 7)]; V.append([dd * q[0] + [0, q[1], 0] for q in L])
    return o, B, X, np.array(V).transpose(1, 0, 2)
def feutre(g, n, tours, seg, K=112, M=88, vague=.0011, graine=3, base=5, large=.60, noeud=1.45):
    """Un feutre garde sa forme : la même, passée d'un angle à une courbe, avec la main du chapelier (un millimètre). Et son ruban de gros-grain, noué à gauche."""
    P = g.maille(n + '_coiffe')[1].reshape(tours, seg, 3); u = np.arange(seg + 1) / seg; A = np.arange(K) / K; Q = CubicSpline(u, np.concatenate([P, P[:, :1]], 1), axis=1, bc_type='periodic')(A); l = np.linalg.norm(np.diff(Q, axis=0), axis=2).mean(1); t = np.concatenate([[0], np.cumsum(np.sqrt(l))])   # le pas suit la racine de la corde : le bord du bord reste rond
    c = CubicSpline(t, Q, axis=0); f = np.linspace(0, t[-1], 700); q = c(f); a = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=2).mean(1))]); ou = np.interp(np.linspace(0, a[-1], M), a, f)
    def surface(ts): X = c(ts); F = tri(fermee(len(ts), K)); N = normales(X.reshape(-1, 3), F).reshape(X.shape); return X + N * ((bruit(X * 24, graine) - .5) * 2 * vague + (bruit(X * 60, graine + 5) - .5) * vague * .6)[..., None], N
    X, _ = surface(ou); d = t[base] + (t[base + 1] - t[base]) * np.linspace(.10, large, 9); R, N = surface(d); ep = np.array([-.0006, .0010, .0014, .0014, .0014, .0014, .0014, .0010, -.0006]); R = R + N * ep[:, None, None]
    k = int(round(noeud / (2 * math.pi) * K)); J = np.arange(k - 5, k + 6) % K; b = np.linspace(-1, 1, 11); bo = R[1:-1][:, J] + N[1:-1][:, J] * (.0008 + .0030 * np.clip(1 - b ** 4, 0, 1) * (1 - .55 * np.exp(-(b / .22) ** 2)))[None, :, None]; return X, R, bo   # le nœud plat : deux coques serrées au milieu
def ouverte(M, K): return np.array([[i * K + j, i * K + j + 1, (i + 1) * K + j + 1, (i + 1) * K + j] for i in range(M - 1) for j in range(K - 1)])
def ferme(X): c = X[-1].mean(0); return np.concatenate([X, [X[-1] * .4 + c * .6], np.repeat(c[None], len(X[0]), 0)[None]])   # le trou du sommet
def queue(X, r=.0021, h=.011, n=8):   # la petite queue du béret, au sommet
    c = X[-1].mean(0); y = unit(np.cross(X[-1][0] - c, X[-1][len(X[0]) // 4] - c)); y = y if y @ (c - X.reshape(-1, 3).mean(0)) > 0 else -y; x = unit(np.cross(y, [0, 0, 1])); z = np.cross(x, y); P = []
    for t, k in ((-.15, 2.4), (.06, 1.25), (.35, 1), (.8, .92), (1, .55)): o = c + y * h * t + x * h * .28 * max(t, 0) ** 2; P.append([o + (x * math.sin(a) + z * math.cos(a)) * r * k for a in np.arange(n) / n * 2 * math.pi])
    return np.array(P)
def jour(P, N, T, F, rayons=72, loin=.12):   # la part du ciel que chaque point voit, sous l'ombre de la tête et de la coiffe elle-même
    from mathutils.bvhtree import BVHTree
    b = BVHTree.FromPolygons(T.tolist(), F.tolist()); g = np.random.default_rng(4).normal(size=(rayons, 3)); g /= np.linalg.norm(g, axis=1)[:, None]; r = np.zeros(len(P))
    for i, (p, n) in enumerate(zip(P, N)): d = g * np.where(g @ n < 0, -1, 1)[:, None]; w = d @ n; o = p + n * .0016; r[i] = sum(q for v, q in zip(d, w) if b.ray_cast(o.tolist(), v.tolist(), loin)[0] is None) / w.sum()
    return r
def pose(g, n, lots, cible):
    """lots : [(points, quadrilatères, ruban, allégé)], dans le repère de l'homme."""
    import bpy; PP, NN, FF, RR = [], [], [], []; k = 0
    for V, Q, r, allege in lots:
        F = tri(Q); H = normales(V, F); o = V.mean(0); s = 1 if ((V - o) * H).sum() > 0 else -1; F = F if s > 0 else F[:, ::-1]; H = H * s; p, f = alleger(V, Q if s > 0 else Q[:, ::-1], cible) if allege else (V, F); i = cKDTree(V).query(p)[1]; PP.append(p); NN.append(H[i]); FF.append(f + k); RR.append(np.full(len(p), float(r))); k += len(p)
    P, N, F, R = np.concatenate(PP), np.concatenate(NN), np.concatenate(FF), np.concatenate(RR); T = [P]; TF = [F]; q = len(P)
    for m in ('_visage', '_cheveux'): _, a, b = g.maille(n + m); T.append(a); TF.append(b + q); q += len(a)
    a = jour(P, N, np.concatenate(T), np.concatenate(TF)); m, _ = g._m(n + '_coiffe'); vieux = {q: g.J['accessors'][i].get('normalized', False) for q, i in m['primitives'][0]['attributes'].items()}
    g.remplace(n + '_coiffe', P, N, F, np.stack([np.clip(.10 + 1.02 * a, 0, 1), np.full(len(P), .5), R, np.ones(len(P))], 1), extras={'coiffes': 1}); at = m['primitives'][0]['attributes']; at['_SI'] = g._ajoute(np.tile(np.array([4, 0, 0, 0], 'u1'), (len(P), 1)), 34962, 'VEC4', vieux['_SI']); at['_SW'] = g._ajoute(np.tile(np.array([255, 0, 0, 0], 'u1'), (len(P), 1)), 34962, 'VEC4', vieux['_SW']); print(n, len(P), 'points', len(F), 'triangles, jour', a.min().round(2), a.mean().round(2), a.max().round(2)); return P, F
REGLE = {'Robert': dict(sg=1, foule=.2, trop=1.02, u1=.022, chute=.012), 'Marcel': dict(sg=-1, foule=.4, trop=1.02, u1=.025, chute=.012, cote=80, graine=3)}
def fais(g, n):
    if n in REGLE: o, B, X, _ = beret(g, n, **REGLE[n]); m = lambda V: V.reshape(-1, 3) @ B + o; q = queue(X); X = ferme(X); return pose(g, n, [(m(X), fermee(*X.shape[:2]), 0, 1), (m(q), fermee(*q.shape[:2]), 0, 0)], 4200)
    if n == 'Susz': o, B, X, V = casquette(g, n); X = ferme(X); m = lambda V: V.reshape(-1, 3) @ B + o; return pose(g, n, [(m(X), fermee(*X.shape[:2]), 0, 1), (m(V[:, ::2]), ouverte(V.shape[0], (V.shape[1] + 1) // 2), 0, 0)], 4200)
    X, R, b = feutre(g, n, *((10, 28) if n == 'Leon' else (11, 30)), **({} if n == 'Leon' else dict(base=6, large=.62))); X = ferme(X); return pose(g, n, [(X.reshape(-1, 3), fermee(*X.shape[:2]), 0, 1), (R.reshape(-1, 3), fermee(*R.shape[:2]), 1, 0), (b.reshape(-1, 3), ouverte(*b.shape[:2]), 1, 0)], 5200)
if __name__ == '__main__':
    qui = sys.argv[3].split(',') if len(sys.argv) > 3 else ['Robert', 'Marcel', 'Susz', 'Leon', 'Inconnu']; g = Glb(sys.argv[1]); assert not any(g.marque(n + '_coiffe').get('coiffes') for n in qui), 'déjà fait'
    for n in qui:
        P, F = fais(g, n)
        if len(sys.argv) > 2 and sys.argv[2].endswith('/'): np.savez(sys.argv[2] + n + '.npz', P=P, F=F)
    g.sauve(sys.argv[2] if len(sys.argv) > 2 and sys.argv[2].endswith('.glb') else sys.argv[1] if len(sys.argv) < 3 else sys.argv[2] + 'essai.glb')
