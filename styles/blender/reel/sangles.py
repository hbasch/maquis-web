# sangles.py <hommes_jeu.glb> [Nom…] : les ceintures, leurs boucles, les bretelles de Baptiste et les poches de poitrine, refaites sur les chemises retombées (après plis_veste.py).
# Avant : la ceinture était un boudin de cuir posé autour de la taille, la boucle une plaque pleine, les bretelles flottaient dans le dos, les coins des poches s'enfonçaient dans la chemise.
# LA CEINTURE : une sangle de 3,5 cm sur 3,5 mm, tendue sur le haut du pantalon (l'enveloppe convexe de la taille, comme un cuir serré). Une ceinture d'homme : le cuir vient de la droite, passe dans le cadre, revient par-dessus vers la gauche, sa pointe tenue par un passant ; l'ardillon repose sur le montant du cadre.
# LA CHEMISE retombe par endroits sur le cuir ; LE PANTALON a ses passants, et sous la ceinture une ombre fine (rentre, pantalon).
# LES BRETELLES : une bande de cuir tendue de la ceinture à la patte du dos, posée sur le tissu là où il est bombé, en corde droite là où il se creuse.
# LES PULLS de Marcel et d'Émile : un bord de côtes au bas, aux poignets et au col, la maille qui bouffe au-dessus (cotes), d'après une photo du camp C3.
# LES POCHES : taillées dans la même toile, cousues à deux millimètres sur la chemise qu'elles suivent ; rabat et bouton.
# Corrigé sur place, une fois par homme (le fichier s'en souvient). COLOR_0 : r = l'ombre, g = la place en travers de la sangle, b = 1 pour un trou ou un bout coupé (lu par peau.js, SANGLE) ; sur un pull, b = 0,5 pour les côtes.
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb, bruit
import bpy; from mathutils import Vector; from mathutils.bvhtree import BVHTree
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; from scipy.spatial import cKDTree, ConvexHull
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
g = Glb(sys.argv[1]); PULLS = ('Marcel', 'Boby'); NOMS = sys.argv[2:] or ('Robert', 'Inconnu', 'Susz') + PULLS
def morceaux(P, T):   # à quel objet appartient chaque point
    u, i = np.unique(np.round(P, 4), axis=0, return_inverse=True); i = i.ravel(); e = np.concatenate([i[T[:, [0, 1]]], i[T[:, [1, 2]]]]); return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(u),) * 2), directed=False)[1][i]
def arbre(P, T): return BVHTree.FromPolygons([tuple(map(float, p)) for p in P], [tuple(map(int, t)) for t in T], epsilon=0.)
def touche(B, o, d, L=1.): r = B.ray_cast(Vector(o), Vector(d), L); return None if r[0] is None else (np.array(r[0]), r[2], r[3])
class Tas:
    def __init__(s): s.P, s.N, s.C, s.T, s.n = [], [], [], [], 0
    def met(s, P, N, C, F):
        P, N = np.asarray(P, float), nrm(np.asarray(N, float)); C = np.broadcast_to(np.asarray(C, float), (len(P), 3)) if np.ndim(C) < 2 else np.asarray(C, float); T = np.array([[f[0], f[k], f[k + 1]] for f in F for k in range(1, len(f) - 1)])
        a = P[T]; sens = (np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]) * N[T].mean(1)).sum(1); T[sens < 0] = T[sens < 0][:, ::-1]; s.P.append(P); s.N.append(N); s.C.append(C); s.T.append(T + s.n); s.n += len(P)
    def fin(s): return np.concatenate(s.P), np.concatenate(s.N), np.concatenate(s.C), np.concatenate(s.T)
def sangle(t, P, D, W, larg, ep, dessous=None, ombre=None, bouts=(0, 0), ch=.0007):
    """Une bande de cuir le long de P. D : vers dehors ; W : en travers ; larg : demi-largeur, point par point ; bouts : fermer le début, la fin. Les tranches ont leurs propres normales : une sangle est plate, pas ronde."""
    n = len(P); larg = np.broadcast_to(larg, (n,)); ep = np.broadcast_to(ep, (n,)); de = np.zeros(n) if dessous is None else dessous; om = np.ones(n) if ombre is None else ombre
    S = [(-1, 0, 0, 0, -1, .35), (-1, 0, 1, -1, -1, .62), (-1, 1, 1, 0, 0, .86), (-.5, 0, 1, 0, 0, 1), (.5, 0, 1, 0, 0, 1), (1, -1, 1, 0, 0, .86), (1, 0, 1, -1, 1, .62), (1, 0, 0, 0, 1, .35)]   # côté, retrait du bord, dessus ?, retrait du dessus, sens de la tranche, ombre
    V, N, C = [], [], []
    for i in range(n):
        for x, r, h, b, k, a in S: V.append(P[i] + W[i] * (x * larg[i] + r * ch) + D[i] * (de[i] + h * ep[i] + b * ch)); N.append(W[i] * k if k else D[i]); C.append((a * om[i], .5 + .5 * x * (1 - .04 * abs(r)), 0))
    m = len(S); F = [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(n - 1) for j in range(m - 1)]; t.met(V, N, C, F)
    for q, i, sg in ((bouts[0], 0, -1), (bouts[1], n - 1, 1)):
        if q: Ta = nrm(P[1] - P[0]) if i == 0 else nrm(P[-1] - P[-2]); a = [P[i] + W[i] * x * larg[i] + D[i] * (de[i] + h * ep[i]) for x, h in ((-1, 0), (1, 0), (1, 1), (-1, 1))]; t.met(a, [Ta * sg] * 4, (.6 * om[i], .5, 1), [(0, 1, 2, 3)])
def jonc(t, P, r, ferme=False, k=8, ombre=1., bout=True):
    """Un fil de métal rond le long de P."""
    P = np.asarray(P, float); n = len(P); V, N = [], []; u = np.array([.123, .456, .789])
    for i in range(n):
        a = P[(i + 1) % n] - P[i - 1] if ferme else P[min(i + 1, n - 1)] - P[max(i - 1, 0)]; a = nrm(a); u = nrm(u - a * (u @ a)); v = np.cross(a, u)
        for j in range(k): w = 2 * math.pi * j / k; d = u * math.cos(w) + v * math.sin(w); V.append(P[i] + d * r); N.append(d)
    if ferme:   # le repère a tourné en faisant le tour : on referme au plus près
        d0 = np.array(V[:k]) - P[0]; dl = np.array(V[-k:]) - P[-1]; dec = max(range(k), key=lambda s: (np.roll(d0, -s, 0) * dl).sum())
    F = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(n - 1) for j in range(k)]
    if ferme: F += [((n - 1) * k + j, (n - 1) * k + (j + 1) % k, (j + 1 + dec) % k, (j + dec) % k) for j in range(k)]
    t.met(V, N, (ombre, .5, 0), F)
    if not ferme and bout:
        for i, sg in ((0, -1), (n - 1, 1)): a = nrm(P[1] - P[0]) if i == 0 else nrm(P[-1] - P[-2]); V2 = [V[i * k + j] for j in range(k)] + [P[i] + a * sg * r * .7]; t.met(V2, [N[i * k + j] + a * sg * .6 for j in range(k)] + [a * sg], (ombre, .5, 0), [(j, (j + 1) % k, k) for j in range(k)])
def ecrit(nom, A, P, Y, NY, C, OS, PO, T2, garde, UV=None):   # garde : les points d'avant qui restent ; le neuf à la suite
    m, nd = g._m(nom); p = m['primitives'][0]; T = g.maille(nom)[2]; nv = np.cumsum(garde) - 1; T = nv[T[garde[T].all(1)]]; k0 = int(garde.sum()); pris = lambda k: A[k][garde]
    Q = np.concatenate([P[garde], Y]); O = (Q.min(0) + Q.max(0)) / 2; S = float((Q.max(0) - Q.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); genre = {k: g.J['accessors'][i] for k, i in p['attributes'].items()}
    fin = {'POSITION': np.round((Q - O) / S * 32767).astype('<i2'), 'NORMAL': np.concatenate([pris('NORMAL')[:, :3], np.round(NY * 127).astype('i1')]), 'COLOR_0': np.concatenate([pris('COLOR_0'), np.c_[np.round(C * 255), np.full(len(C), 255)].clip(0, 255).astype('u1')]), '_SI': np.concatenate([pris('_SI'), OS.astype('u1')]), '_SW': np.concatenate([pris('_SW'), PO.astype('u1')])}
    if 'TEXCOORD_0' in p['attributes']: fin['TEXCOORD_0'] = np.concatenate([pris('TEXCOORD_0'), np.round(UV * 65535).clip(0, 65535).astype('<u2')])
    p['attributes'] = {k: g._ajoute(fin[k], 34962, genre[k]['type'], bool(genre[k].get('normalized'))) for k in p['attributes']}; T = np.concatenate([T, T2 + k0]); p['indices'] = g._ajoute(T.reshape(-1).astype('<u2'), 34963, 'SCALAR'); return len(Q), len(T)
def poids(cible, A, P, k=6):   # les os du tissu qu'on touche
    d, i = cKDTree(P).query(cible, k=k); w = 1 / (d ** 2 + 1e-6); W = np.zeros((len(cible), 256)); si, sw = A['_SI'].astype(int), A['_SW'].astype(float)
    for j in range(k):
        for c in range(4): np.add.at(W, (np.arange(len(cible)), si[i[:, j], c]), w[:, j] * sw[i[:, j], c])
    return W / W.sum(1, keepdims=True)
def quatre(W): o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w = np.round(w / w.sum(1, keepdims=True) * 255).astype(int); w[:, 0] += 255 - w.sum(1); o[w == 0] = 0; return o, w
def enveloppe(B, c, dirs, L):
    """Le rayon de l'enveloppe convexe d'une taille ou d'un poignet, angle par angle : c'est là que se pose un cuir serré ou un bord de côtes."""
    K = len(dirs); e1 = dirs[0]; e2 = dirs[K // 4]; e2 = nrm(e2 - e1 * (e2 @ e1)); X = []; dp = np.stack([dirs @ e1, dirs @ e2], 1)
    for d in dirs: h = touche(B, c + d * L, -d, L); X.append(((h[0] - c) @ e1, (h[0] - c) @ e2) if h else (0, 0))
    X = np.array(X); X = X[np.linalg.norm(X, axis=1) > L / 6]
    if len(X) < K // 3: return None
    q = X[ConvexHull(X).vertices]; r = np.zeros(K)
    for i, d in enumerate(dp):   # où le rayon coupe le contour
        for a, b in zip(q, np.roll(q, -1, 0)):
            M = np.array([[d[0], a[0] - b[0]], [d[1], a[1] - b[1]]]); dt = np.linalg.det(M)
            if abs(dt) > 1e-12: t_, u_ = np.linalg.solve(M, a); r[i] = max(r[i], t_) if -1e-9 <= u_ <= 1 + 1e-9 else r[i]
    for _ in range(12): r = np.maximum(r, (np.roll(r, 1) + np.roll(r, -1)) / 2 - 1e-5); r = .5 * r + .25 * (np.roll(r, 1) + np.roll(r, -1))
    return r
def ceinture(nom, P, lab, Pb, Tb):
    """La sangle tendue sur la taille : le haut du pantalon, coupé sous elle, et la chemise rentrée. Rend le cuir et le métal."""
    vieux = [c for c in np.unique(lab) if (lab == c).sum() == 104 and P[lab == c][:, 1].min() > .8]; assert len(vieux) == 1, vieux; Q = P[lab == vieux[0]]; yc = (Q[:, 1].min() + Q[:, 1].max()) / 2; H = .0175; EP = .0034
    zc = (Q[:, 2].min() + Q[:, 2].max()) / 2; B = arbre(Pb, Tb); K = 360; an = np.arange(K) * 2 * math.pi / K; dirs = np.c_[np.sin(an), np.zeros(K), np.cos(an)]
    taille = lambda y: enveloppe(B, np.array([0, y, zc]), dirs, .30)
    rb, rh = np.maximum(taille(yc - H + .003), taille(yc - .006)), np.minimum(taille(yc + H - .004), taille(yc + .004) + .004); print(nom, 'ceinture à', round(yc, 3), 'rayon devant', rb[0].round(3), 'côté', rb[90].round(3), 'haut moins bas mm', ((rh - rb) * 1000).round(1)[[0, 90, 180, 270]])
    rb, rh = rb + .0012, rh + .0012; ce = np.array([0, yc, zc]); X = lambda a, h: ce + np.array([math.sin(a), 0, math.cos(a)]) * np.interp(a % (2 * math.pi), np.r_[an, 2 * math.pi], np.r_[(rb + (rh - rb) * (h + 1) / 2), (rb[0] + (rh[0] - rb[0]) * (h + 1) / 2)]) + [0, h * H, 0]
    fin_ = np.linspace(-math.pi, math.pi, 1441); L = np.array([X(a, 0) for a in fin_]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; s -= np.interp(0, fin_, s); ang = lambda x: np.interp(x, s, fin_)   # x : la longueur de cuir depuis le milieu du ventre, vers sa gauche
    def repere(x): a = ang(x); p = X(a, 0); w = nrm(X(a, 1) - X(a, -1)); ta = nrm(X(a + .01, 0) - X(a - .01, 0)); d = nrm(np.cross(w, ta)); d = d if d @ [math.sin(a), 0, math.cos(a)] > 0 else -d; return p, d, w
    def bande(t, xs, larg, ep, dessous, ombre, bouts): r = [repere(x) for x in xs]; sangle(t, np.array([q[0] for q in r]), np.array([q[1] for q in r]), np.array([q[2] for q in r]), larg, ep, dessous, ombre, bouts)
    cu, me = Tas(), Tas()
    xs = np.linspace(s[0], s[-1], 97); bande(cu, xs, H, EP, None, 1 - .45 * ss(-.004, .012, xs) * ss(.135, .115, xs), (0, 0))   # le tour complet ; sous la pointe, à l'ombre
    x2 = np.r_[np.linspace(-.021, .045, 15), np.linspace(.052, .128, 13), .133, .1365, .1385]; mont = ss(-.021, .012, x2) * (EP + .0004) + .0016 * np.exp(-((x2 - .019) / .010) ** 2); larg = H * np.where(x2 > .125, np.sqrt(np.maximum(1 - ((x2 - .125) / .0142) ** 2, .02)), 1); bande(cu, x2, larg, EP, mont, np.where(x2 < -.012, .8, 1.) * (1 - .35 * np.exp(-((x2 - .052) / .009) ** 2)), (1, 1))   # la pointe, par-dessus
    # le passant
    x0 = .0465; h2 = H + .0016; c = [(-h2, -.0004), (-h2, EP * 2 + .0008), (-h2 + .0016, EP * 2 + .0024), (0, EP * 2 + .0026), (h2 - .0016, EP * 2 + .0024), (h2, EP * 2 + .0008), (h2, -.0004)]; V, N, C = [], [], []
    for i, x in enumerate((x0, x0 + .0008, x0 + .0055, x0 + .0102, x0 + .011)):
        q, e, v = repere(x); b = -.0008 if i in (0, 4) else 0
        for j, (a_, z_) in enumerate(c): V.append(q + v * a_ + e * (z_ + b)); m_ = (c[min(j + 1, 6)][0] - c[max(j - 1, 0)][0], c[min(j + 1, 6)][1] - c[max(j - 1, 0)][1]); N.append(nrm(v * -m_[1] + e * m_[0])); C.append((.9 if 0 < i < 4 else .6, .5 + .4 * a_ / h2, 0))
    cu.met(V, N, C, [(i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1) for i in range(4) for j in range(6)])
    # les trous
    for x in (.0265, .0775, .103):
        q, e, v = repere(x); z = np.interp(x, x2, mont) + EP + .00025; ta = np.cross(v, e); cu.met([q + e * z] + [q + e * z + (v * math.cos(b) + ta * math.sin(b)) * .0021 for b in np.arange(10) * math.pi / 5], [e] * 11, [(0, .5, 1)] * 11, [(0, 1 + j, 1 + (j + 1) % 10) for j in range(10)])
    # la boucle : un cadre de fil rond, aux coins arrondis, couché sur le cuir ; l'ardillon sort du trou et se pose sur le montant
    bw, bh, rc = .0215, .0222, .0055; co = []
    for cx, cy, a0 in ((bw - rc, bh - rc, 0), (-bw + rc, bh - rc, 90), (-bw + rc, -bh + rc, 180), (bw - rc, -bh + rc, 270)): co += [(cx + rc * math.cos(math.radians(a0 + b)), cy + rc * math.sin(math.radians(a0 + b))) for b in (0, 30, 60, 90)]
    pts = []; co = np.array(co)
    for a_, b_ in zip(co, np.roll(co, -1, 0)): m_ = max(1, int(np.linalg.norm(b_ - a_) / .008)); pts += [a_ + (b_ - a_) * i / m_ for i in range(m_)]
    haut_ = lambda x: EP + .0016 + (.0002 if x < 0 else -.0012 * ss(0, bw, x)); V = []
    for x, h in pts: q, e, v = repere(x); V.append(q + v * h + e * haut_(x))
    jonc(me, V, .0018, True)
    A_ = []
    for x, z in ((.0055, EP + .0010), (.0035, EP * 2 + .0008), (-.001, EP * 2 + .0012), (-.008, EP + .0046), (-.015, EP + .0049), (-bw, EP + .0050), (-bw - .0032, EP + .0040)): q, e, v = repere(x); A_.append(q + e * z)
    jonc(me, A_, .0014, k=6); return cu, me, vieux, (B, yc, H, EP, repere, zc, fin_, s, lambda a, h: np.interp(a % (2 * math.pi), np.r_[an, 2 * math.pi], np.r_[rb + (rh - rb) * (h + 1) / 2, rb[0] + (rh[0] - rb[0]) * (h + 1) / 2]) + EP)
def range_poids(nom, W): p = g._m(nom)[0]['primitives'][0]['attributes']; o_, w_ = quatre(W); [p.__setitem__(k, g._ajoute(v.astype('u1'), 34962, g.J['accessors'][p[k]]['type'], bool(g.J['accessors'][p[k]].get('normalized')))) for k, v in (('_SI', o_), ('_SW', w_))]
def affine(nom, lo, hi, cote, ou=None):
    """La maille coupée plus fin entre deux hauteurs (ou là où ou(P) est vrai) : toute arête plus longue que cote est partagée, les triangles voisins suivent, il ne reste pas de fente."""
    A, P, T = g.maille(nom); e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e, k = np.unique(np.sort(e, 1), axis=0, return_inverse=True); k = k.ravel().reshape(3, -1).T; u = np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].ravel(); N = A['NORMAL'].astype(float)[:, :3] / 127; N = nrm(np.stack([np.bincount(u, N[:, c]) for c in range(3)], 1))[u]
    a, b = e.T; z = ou(P) if ou else (P[:, 1] > lo) & (P[:, 1] < hi) & (np.abs(P[:, 0]) < .24); c = (np.linalg.norm(P[a] - P[b], axis=1) > cote) & z[e].all(1); a, b = a[c], b[c]; q = np.where(c, np.cumsum(c) - 1 + len(P), -1)[k]; m = (P[a] + P[b]) / 2; m = .4 * m + .3 * (2 * m - N[a] * ((m - P[a]) * N[a]).sum(1)[:, None] - N[b] * ((m - P[b]) * N[b]).sum(1)[:, None]); R = []
    for t, f in zip(T, q):
        n = [j for j in range(3) if f[j] >= 0]
        if not n: R.append(t); continue
        if len(n) == 3: R += [(t[0], f[0], f[2]), (f[0], t[1], f[1]), (f[2], f[1], t[2]), (f[0], f[1], f[2])]; continue
        j = n[0] if len(n) == 1 else next(i for i in range(3) if f[i] < 0); x, y, z = t[j], t[(j + 1) % 3], t[(j + 2) % 3]
        if len(n) == 1: R += [(x, f[j], z), (f[j], y, z)]
        else: p1, p2 = f[(j + 1) % 3], f[(j + 2) % 3]; R += [(z, p2, p1)] + ([(x, y, p1), (x, p1, p2)] if np.linalg.norm(P[x] - (P[y] + P[z]) / 2) < np.linalg.norm(P[y] - (P[x] + P[z]) / 2) else [(x, y, p2), (y, p1, p2)])
    W = np.zeros((len(P), 256)); np.add.at(W, (np.arange(len(P))[:, None], A['_SI'].astype(int)), A['_SW'].astype(float)); W /= W.sum(1, keepdims=True); moy = lambda v: (v[a].astype(float) + v[b]) / 2; ecrit(nom, A, P, m, nrm(N[a] + N[b]), moy(A['COLOR_0'])[:, :3] / 255, *quatre(moy(W)), np.array(R) - len(P), np.ones(len(P), bool), moy(A['TEXCOORD_0']) / 65535); p = g._m(nom)[0]['primitives'][0]; p['indices'] = g._ajoute(np.array(R).reshape(-1).astype('<u2'), 34963, 'SCALAR'); return len(m)
def rentre(nom, yh, zc, face, an_, sx_, EP):
    """La chemise sort de la ceinture en bouffant : par endroits son pli retombe sur le cuir, ailleurs elle y plonge. Elle était coupée d'un trait, et l'on voyait dans le trou. Son bas suit le bassin, comme la ceinture : quand l'homme se penche, ils ne se quittent plus."""
    nf = [affine(nom + '_haut', yh - a_, yh + b_, c) for a_, b_, c in ((.040, .065, .018), (.030, .060, .010), (.020, .012, .006))]; A, P, T = g.maille(nom + '_haut'); l = morceaux(P, T); u_ = np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].ravel(); q = np.bincount(u_)[:, None]; som = lambda v: np.stack([np.bincount(u_, v[:, c_]) for c_ in range(v.shape[1])], 1) / q
    X = som(P); t = u_[T]; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); dg = np.maximum(np.bincount(e.ravel(), minlength=len(X)), 1)[:, None]; gros_ = (np.bincount(u_, l == np.bincount(l).argmax()) > 0) & (np.abs(X[:, 0]) < .23); moy = lambda v: np.stack([np.bincount(e[:, 0], v[e[:, 1], c_], len(v)) + np.bincount(e[:, 1], v[e[:, 0], c_], len(v)) for c_ in range(v.shape[1])], 1) / dg
    def polaire(X): fi = np.arctan2(X[:, 0], X[:, 2] - zc); return fi, np.hypot(X[:, 0], X[:, 2] - zc), X[:, 1] - yh, face(fi, 1)
    fi = polaire(X)[0]; tour = np.c_[np.sin(fi), 0 * fi, np.cos(fi)] * .15; libre = ss(.055, .085, np.abs(np.interp(fi, an_, sx_))); de = .0008 + .0085 * bruit(tour / .036, 3) * libre; bu = .0010 + .0050 * bruit(tour / .027, 4) * (.3 + .7 * libre)
    for i_ in range(5):   # dehors, puis on repasse ce que MakeHuman avait chiffonné, et on recommence : la fin tient l'ourlet sur sa ligne
        fi, r, h, c = polaire(X); m = gros_ & (h > -.030) & (h < .040); h2 = np.where(np.abs(h + de) < .0032, -de, h) if i_ == 4 else h; r2 = np.maximum(r, c + .0004 + bu * (1 - np.exp(-np.maximum(h2 + de, 0) / .005))); r2 = np.where(h2 >= -de - 1e-6, r + (r2 - r) * ss(.034, .010, h2), np.minimum(r, c - EP - .0010)); f = np.where(m, r2 / np.maximum(r, 1e-6), 1); X[:, 0] *= f; X[:, 2] = zc + (X[:, 2] - zc) * f; X[:, 1] = np.where(m, yh + h2, X[:, 1])
        if i_ == 4: break
        # un repli : un triangle qui, vu du dehors, tourne à l'envers ou se présente par la tranche
        a_, b_ = X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]; n = np.cross(a_, b_); g_ = X[t].mean(1) - [0, 0, zc]; g_[:, 1] = 0; q_ = (nrm(n) * nrm(g_)).sum(1); q_ *= np.sign(np.median(q_[gros_[t].all(1)])); mal = np.zeros(len(X)); np.maximum.at(mal, t.ravel(), np.repeat((q_ < .30).astype(float), 3)); mal = (mal * gros_ * (h > .002) * (h < .070))[:, None]
        print(nom, 'repliés', int(mal.sum()), end=' ; ')
        for _ in range(6): mal = np.maximum(mal, np.minimum(moy(mal) * 1.6, 1))
        for _ in range(40): X += (moy(X) - X) * mal * .6
        w = (ss(.066, .045, h) * ss(-.002, .006, h) * gros_)[:, None]
        for k_ in (.5, -.5) * 4: X += (moy(X) - X) * w * k_
    pose_(nom, X[u_]); h = P[:, 1] - yh; W = np.zeros((len(P), 256)); np.add.at(W, (np.arange(len(P))[:, None], A['_SI'].astype(int)), A['_SW'].astype(float)); W /= W.sum(1, keepdims=True); b = (ss(.075, .008, h) * (np.abs(P[:, 0]) < .24) * (W[:, [6, 7, 8, 12, 13, 14]].sum(1) < .3))[:, None]; H1 = np.zeros((1, 256)); H1[0, 0] = 1; range_poids(nom + '_haut', W * (1 - b) + H1 * b); print('chemise sur la ceinture, points neufs', nf)
def pantalon(nom, yb, H, EP, repere, bout):
    """Le haut du pantalon : l'ombre d'un cuir de trois millimètres, pas une bande noire de deux centimètres (elle datait de l'ancienne ceinture) ; et des passants, taillés dans la même toile."""
    A, P, T = g.maille(nom + '_bas'); C = A['COLOR_0'].copy(); d = yb - P[:, 1]; k = ss(.036, .024, d); C[:, 0] = np.round(C[:, 0] * (1 - k) + 255 * (.60 + .40 * ss(.0, .018, d)) * k); p = g._m(nom + '_bas')[0]['primitives'][0]['attributes']; p['COLOR_0'] = g._ajoute(C, 34962, g.J['accessors'][p['COLOR_0']]['type'], True)
    A = g.maille(nom + '_bas')[0]; B = arbre(P, T); uv = A['TEXCOORD_0'] / 65535.; t = Tas(); UV = []; prof = [(-H + .0016, EP + .0002), (-H * .4, EP + .0005), (H * .4, EP + .0005), (H - .0016, EP + .0002), (H + .0008, EP * .5), (H + .0022, -.0015)]
    for x in (-.108, .158, -.275, .285) + ((bout - .085, .085 - bout) if nom == 'Robert' else (bout - .002,)):
        q, e, v = repere(x); la = np.cross(v, e); sur = lambda h: 0. if (c := touche(B, q + v * h + e * .05, -e, .12)) is None else .05 - c[2]; X = np.array([q + v * h + e * z for h, z in [(-H - .0100, sur(-H - .0100) - .0008), (-H - .0085, sur(-H - .0085) + .0002), (-H - .0030, sur(-H - .0030) + .0006), (-H - .0004, EP * .6)] + prof]); ta = nrm(np.gradient(X, axis=0)); D = nrm(np.cross(la, ta)); D *= np.sign((D * e).sum(1))[:, None]; n0 = t.n; sangle(t, X, D, np.tile(la, (len(X), 1)), .0058, .0009, ch=.0003)
        r = touche(B, q - v * (H + .020) + e * .05, -e, .12); i = T[r[1]]; E = P[i[1:]] - P[i[0]]; M = np.linalg.lstsq(np.stack([E @ la, E @ v], 1), uv[i[1:]] - uv[i[0]], rcond=None)[0]; Y = np.concatenate(t.P)[n0:] - r[0]; UV.append(uv[i[0]] + np.stack([(r[0] - P[i[0]]) @ la + Y @ la, (r[0] - P[i[0]]) @ v + (Y @ v) * .5], 1) @ M)
    V, N, C, F = t.fin(); C[:, 1] = A['COLOR_0'][0, 1] / 255.; W = np.zeros((len(V), 256)); W[:, 0] = 1; print(nom, 'passants', ecrit(nom + '_bas', A, P, V, N, C, *quatre(W), F, np.ones(len(P), bool), np.concatenate(UV)))
def bretelles(cu, P, lab, Ph0, Th0, yb, ceint):
    """Deux bandes tendues sur la chemise et la patte du dos ; en bas elles entrent dans la ceinture du pantalon, où elles sont boutonnées. yb : le haut de la ceinture. Rend les morceaux remplacés et, pour chaque point neuf, sa place le long."""
    vieux = [c for c in np.unique(lab) if (lab == c).sum() in (256, 48) and P[lab == c][:, 1].min() > .8]; LA, E = .0128, .0021; fait = []; large = []; B = arbre(Ph0, Th0)
    if not vieux: return vieux
    hp = max([P[lab == c][:, 1].max() for c in vieux if (lab == c).sum() == 48])   # le haut de la patte : les bandes s'arrêtent dessous
    def face(b, D, W, l):   # vers où regarde le tissu, à grands traits : la bande se couche dessus
        N = np.zeros_like(D)
        for i in range(len(b)):
            for k in (-1.6, -.8, 0, .8, 1.6):
                h = B.ray_cast(Vector(b[i] + W[i] * k * l[i] + D[i] * .09), Vector(-D[i]), .14)
                if h[0] is not None: n = np.array(h[1]); N[i] += n if n @ D[i] > 0 else -n
        return nrm(lisse(nrm(N + D * .5), 30))
    def pose(b, D, W, l, sur=0.):   # la hauteur du tissu sous la bande, puis la corde tendue. Près de la ceinture, seule la ligne du milieu compte : le cuir s'y enfonce dans la chemise qui bouffe
        be = np.full(len(b), -.02); et = ss(yb + .004, yb + .060, b[:, 1])
        for i in range(len(b)):
            for k in np.linspace(-1, 1, 11):
                h = touche(B, b[i] + W[i] * k * l[i] * et[i] + D[i] * .09, -D[i], .14)
                if h: be[i] = max(be[i], .09 - h[2])
        be = np.maximum(be, np.r_[be[:1], be[:-1]] - .004); be = np.maximum(be, np.r_[be[1:], be[-1:]] - .004) + .0004 + sur; bas = b[:, 1] < yb + .0005
        for i in np.where(b[:, 1] < yb + .060)[0]:   # au ras de la ceinture elle passe derrière elle ; sur six centimètres, c'est la chemise qui s'écrase
            if bas[i]: be[i] = (ceint(b[i]) - b[i]) @ D[i] - E - .0004
            else: be[i] = min(be[i], be[i] - .03 * ss(yb + .060, yb + .025, b[i, 1]))
        h = be.copy()
        for _ in range(900): X = b + D * h[:, None]; h[1:-1] = np.maximum(be[1:-1], (((X[:-2] + X[2:]) / 2 - b[1:-1]) * D[1:-1]).sum(1))
        return h
    def lisse(a, n):
        for _ in range(n): a[1:-1] = (a[:-2] + 2 * a[1:-1] + a[2:]) / 4
        return a
    for c in vieux:
        R = P[lab == c].reshape(-1, 4, 3)
        if len(R) == 64:
            b, D, W = R[:, [0, 3]].mean(1), R[:, [1, 2]].mean(1) - R[:, [0, 3]].mean(1), R[:, 3] - R[:, 0]; assert np.abs(np.linalg.norm(W, axis=1) - .025).max() < .004; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(b, axis=0), axis=1))]; x = np.linspace(0, s[-1], 104); b, D, W = (np.stack([np.interp(x, s, a[:, k]) for k in range(3)], 1) for a in (b, D, W)); D = nrm(lisse(nrm(D), 12)); W = nrm(W - D * (W * D).sum(1, keepdims=True)); l = np.full(len(b), LA); D = face(b, D, W, l); W = nrm(W - D * (W * D).sum(1, keepdims=True))
            h = pose(b, D, W, l); X = lisse(b + D * h[:, None], 2); X += D * (np.maximum(0, ((b + D * h[:, None] - X) * D).sum(1)))[:, None]; f = ss(yb + .001, yb - .005, X[:, 1]); X -= D * (.006 * f)[:, None]; Ta = np.gradient(X, axis=0); D = nrm(D - nrm(Ta) * (D * nrm(Ta)).sum(1, keepdims=True)); W = nrm(np.cross(Ta, D)) * np.sign((np.cross(Ta, D) * W).sum(1))[:, None]; g_ = (X[:, 1] > yb - .007) & ((X[:, 2] > 0) | (X[:, 1] > hp - .016)); a = cu.n; sangle(cu, X[g_], D[g_], W[g_], LA, E); fait.append((a, cu.n, X[g_], 8)); g_ &= (X[:, 1] < hp + .014) & (X[:, 2] < 0); large.append(np.abs(X[g_, 0]).max() + LA * np.abs(W[g_, 0]).max())
    V_, _, _, F_ = cu.fin(); B = arbre(np.concatenate([Ph0, V_]), np.concatenate([Th0, F_ + len(Ph0)]))   # la patte couvre les deux bandes
    for c in vieux:
        R = P[lab == c].reshape(-1, 4, 3)
        if len(R) == 12:
            y = np.linspace(R[:, :, 1].max() + .012, yb - .007, 30); b = np.c_[np.zeros(30), y, np.full(30, R[:, :, 2].mean())]; D = np.tile([0, 0, -1.], (30, 1)); W = np.tile([1., 0, 0], (30, 1)); u = R[:, :, 1].max() - y; m = max(large) + .0045; l = np.interp(u, [-.012, -.006, .018, .072, .2], [m - .003, m, m - .001, .0134, .0128]); h = pose(b, D, W, l); X = lisse(b + D * h[:, None], 2); f = ss(yb + .001, yb - .005, y); X -= D * (.006 * f)[:, None]; Ta = np.gradient(X, axis=0); D = nrm(D - nrm(Ta) * (D * nrm(Ta)).sum(1, keepdims=True)); a = cu.n; sangle(cu, X, D, W, l, E + .0004, bouts=(1, 0)); fait.append((a, cu.n - 4, X, 8))
    return vieux, fait
def poches(nom, A, P, T, lab):
    """Deux poches plaquées à rabat, dans la toile de la chemise."""
    vieux = [c for c in np.unique(lab) if (lab == c).sum() == 30]; gros = np.bincount(lab).argmax()
    if not vieux: return None
    m = lab[T[:, 0]] == gros; Ts = T[m]; B = arbre(P, Ts); uv = A['TEXCOORD_0'] / 65535.; col = A['COLOR_0'] / 255.; t = Tas(); UV = []; V_ = P[np.isin(lab, vieux)]; graine = np.median(A['COLOR_0'][lab == gros][:, 1]) / 255
    def tissu(x, y):
        h = touche(B, [x, y, .5], [0, 0, -1.], 1.)
        a, b, c = P[Ts[h[1]]]; w = np.linalg.solve(np.stack([a, b, c], 1), h[0]); return h[0], w @ uv[Ts[h[1]]], w @ col[Ts[h[1]]][:, 0]
    for cote in (-1, 1):
        q = V_[V_[:, 0] * cote > 0]; xc = (q[:, 0].min() + q[:, 0].max()) / 2; yt = q[:, 1].max(); w, h = .0485, .107; nx, ny = 11, 12
        def piece(w, h, coin, pointe, ep, sur, ombre):   # une pièce de toile posée : ses bords descendent au tissu
            us, vs = np.linspace(-1, 1, nx), np.linspace(0, 1, ny if h > .06 else 6); G = np.zeros((len(vs), nx, 3)); Z = np.zeros((len(vs), nx)); U = np.zeros((len(vs), nx, 2)); O = np.zeros((len(vs), nx))
            for i, v in enumerate(vs):
                for j, u in enumerate(us):
                    yb_ = h * v + pointe * v * (1 - abs(u)); r = max(0, (h * v - (h - coin)) / coin) if coin else 0; x = xc + u * (w - (1 - math.sqrt(max(0, 1 - min(1, r) ** 2))) * coin); p, U[i, j], O[i, j] = tissu(x, yt - yb_); G[i, j] = p; Z[i, j] = p[2]
            z = Z.copy()
            for _ in range(10): z[1:-1, 1:-1] = np.maximum(Z[1:-1, 1:-1], (z[:-2, 1:-1] + z[2:, 1:-1] + z[1:-1, :-2] + z[1:-1, 2:]) / 4)   # deux épaisseurs de toile plissent moins qu'une
            z = z + sur + ep; n_ = nrm(np.stack([-np.gradient(z, axis=1) / np.gradient(G[..., 0], axis=1), -np.gradient(z, axis=0) / np.gradient(G[..., 1], axis=0), np.ones_like(z)], -1)); V = np.concatenate([G[..., :2], z[..., None]], -1); nv = len(vs); k0 = t.n
            t.met(V.reshape(-1, 3), n_.reshape(-1, 3), np.c_[(O * ombre(vs)[:, None]).ravel(), np.full(nv * nx, graine), np.zeros(nv * nx)], [(i * nx + j, i * nx + j + 1, (i + 1) * nx + j + 1, (i + 1) * nx + j) for i in range(nv - 1) for j in range(nx - 1)]); UV.append(U.reshape(-1, 2))
            tour = [(0, j) for j in range(nx)] + [(i, nx - 1) for i in range(1, nv)] + [(nv - 1, j) for j in range(nx - 2, -1, -1)] + [(i, 0) for i in range(nv - 2, 0, -1)]; c_ = V.reshape(-1, 3).mean(0); a = np.array([V[i, j] for i, j in tour]); e = nrm((a - c_) * [1, 1, 0]); bas = a + e * .0009; bas[:, 2] = np.array([Z[i, j] for i, j in tour]) + sur - .0012; u_ = np.array([U[i, j] for i, j in tour]); o_ = np.array([O[i, j] for i, j in tour]); n = len(tour)
            t.met(np.concatenate([a, bas]), np.concatenate([e + [0, 0, .7], e + [0, 0, .1]]), np.c_[np.r_[o_ * .80, o_ * .50], np.full(2 * n, graine), np.zeros(2 * n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); UV.append(np.concatenate([u_, u_])); return V
        piece(w, h, .013, 0., .0015, 0., lambda v: 1 - .35 * ss(.40, .30, v)); F_ = piece(w + .002, .032, .006, .008, .0016, .0016, lambda v: 1. + 0 * v)
        b = F_[-1, nx // 2] + [0, .0085, .0010]; an = np.arange(12) * math.pi / 6; r = .0056; di = np.c_[np.cos(an), np.sin(an), 0 * an]; ce_ = np.array([147.5, 733.5]) / 1024; t.met(np.concatenate([[b + [0, 0, .0004]], b + di * r * .86 + [0, 0, .0006], b + di * r, b + di * r - [0, 0, .0022]]), np.concatenate([[[0, 0, 1]], di * .15 + [0, 0, 1], di + [0, 0, .5], di]), [(1, graine, 0)] * 25 + [(.5, graine, 0)] * 12, [(0, 1 + j, 1 + (j + 1) % 12) for j in range(12)] + [(1 + k * 12 + j, 1 + k * 12 + (j + 1) % 12, 13 + k * 12 + (j + 1) % 12, 13 + k * 12 + j) for k in (0, 1) for j in range(12)]); UV.append(np.concatenate([[ce_], ce_ + di[:, :2] * 2.4 / 1024, ce_ + di[:, :2] * 3. / 1024, ce_ + di[:, :2] * 3. / 1024]))
    return vieux, t, np.concatenate(UV)
def boutonne(nom):
    """Le devant d'une chemise, le côté gauche par-dessus : fermé par ses boutons, il ne bâille pas. Les deux pans sont reconnus à ce qui les tient, pas à ce qu'on voit : celui de dessus revient contre l'autre, celui de dessous passe derrière."""
    A, P, T = g.maille(nom + '_haut'); l = morceaux(P, T); gros = np.bincount(l).argmax(); u, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); t = inv[T[l[T[:, 0]] == gros]]; dev = (np.abs(u[:, 0]) < .075) & (u[:, 2] > .05); y0, y1 = u[dev, 1].min(), np.quantile(u[dev, 1], .97)
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); e = e[dev[e].all(1)]; r = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(u),) * 2), directed=False)[1]; G = np.bincount(r[dev & (u[:, 0] > .055)]).argmax(); D = np.bincount(r[dev & (u[:, 0] < -.055)]).argmax()
    if G == D: print(nom, 'devant d\'une pièce'); return
    dessus, sous = dev & (r == G), dev & (r == D); Bs = arbre(u, t[sous[t].all(1)]); ys = np.linspace(y0, y1, 60); xe = np.array([u[dessus & (np.abs(u[:, 1] - y) < .016)][:, 0].min() for y in ys])
    for _ in range(2): xe[1:-1] = (xe[:-2] + 2 * xe[1:-1] + xe[2:]) / 4
    X = np.interp(u[:, 1], ys, xe); Bd = arbre(u, t[dessus[t].all(1)]); z = lambda B, x, y: (lambda h: np.nan if h[0] is None else h[0][2])(B.ray_cast(Vector((x, y, .5)), Vector((0, 0, -1)), .6)); ba = np.array([z(Bd, x + .002, y) - z(Bs, x + .002, y) for x, y in zip(xe, ys)]); ok = ~np.isnan(ba); ba = np.interp(ys, ys[ok], ba[ok])
    for _ in range(3): ba[1:-1] = (ba[:-2] + 2 * ba[1:-1] + ba[2:]) / 4
    Y = u.copy(); Y[dessus, 2] -= (np.interp(u[:, 1], ys, ba - .0018) * ss(.055, .004, u[:, 0] - X))[dessus]; Bd = arbre(Y, t[dessus[t].all(1)])
    for i in np.where(sous & (u[:, 0] > X - .002))[0]: q = z(Bd, u[i, 0], u[i, 1]); Y[i, 2] = Y[i, 2] if np.isnan(q) else min(Y[i, 2], q - .0018)
    pose_(nom, P + (Y - u)[inv]); print(nom, 'devant : bâillait de', (ba.max() * 1000).round(1), 'mm ; boutonné')
def pose_(nom, Q):   # range les points déplacés, normales refaites de la même façon qu'avant
    A, P, T = g.maille(nom + '_haut'); u_ = np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].ravel(); k = np.bincount(u_); so = lambda a: np.stack([np.bincount(u_, a[:, c]) for c in range(3)], 1) / k[:, None]; t = u_[T]; tn = lambda V: (lambda n: nrm(np.stack([np.bincount(t.ravel(), np.repeat(n[:, c], 3), len(k)) for c in range(3)], 1)))(np.cross(V[t[:, 1]] - V[t[:, 0]], V[t[:, 2]] - V[t[:, 0]])); a0, a1, N0 = tn(so(P)), tn(so(Q)), nrm(so(A['NORMAL'].astype(float)[:, :3])); sg = np.sign((a0 * N0).sum(1).mean()); N = nrm(sg * a1 + N0 - sg * a0)[u_]
    m, nd = g._m(nom + '_haut'); a = m['primitives'][0]['attributes']; O = (Q.min(0) + Q.max(0)) / 2; S = float((Q.max(0) - Q.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); ty = lambda c: (g.J['accessors'][a[c]]['type'], bool(g.J['accessors'][a[c]].get('normalized'))); a['POSITION'] = g._ajoute(np.round((Q - O) / S * 32767).astype('<i2'), 34962, *ty('POSITION')); a['NORMAL'] = g._ajoute(np.round(N * 127).astype('i1'), 34962, *ty('NORMAL'))
def ombre(nom, ou=None):
    """L'ombre des creux, un nombre par point. Elle avait été comptée dans le devant boutonné, replié sur lui-même : on y voyait une fente noire. Recomptée sur l'habit retombé ; un point caché entre deux épaisseurs prend l'ombre de ses voisins."""
    A, P, T = g.maille(nom + '_haut'); l = morceaux(P, T); V, F = [P], [T]
    for k in ('bas', 'peau'):
        try: _, q, t = g.maille(f'{nom}_{k}'); V.append(q); F.append(t + sum(map(len, V[:-1])))
        except Exception: pass
    B = arbre(np.concatenate(V), np.concatenate(F)); N = nrm(A['NORMAL'].astype(float)[:, :3]); i = np.arange(56) + .5; ph = i * math.pi * (3 - math.sqrt(5)); z = np.sqrt(1 - i / 56); H = np.c_[np.cos(ph) * np.sqrt(1 - z * z), np.sin(ph) * np.sqrt(1 - z * z), z]
    u, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True); inv = inv.ravel(); Nu = np.zeros_like(u); np.add.at(Nu, inv, N); Nu = nrm(Nu); a = np.zeros(len(u)); cache = np.zeros(len(u), bool)
    for j in range(len(u)):
        n = Nu[j]; x = nrm(np.cross(n, [.31, .57, .76])); y = np.cross(n, x); o = Vector(u[j] + n * .005); d = H @ np.stack([x, y, n]); r = [B.ray_cast(o, Vector(v), .11) for v in d]; a[j] = np.mean([1. if q[0] is None else min(1, q[3] / .11) ** .7 * .6 for q in r]); r = B.ray_cast(Vector(u[j] + n * .0006), Vector(n), .012); cache[j] = r[0] is not None
    e = inv[np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])]; q = np.bincount(e.ravel(), minlength=len(u)).astype(float); c = (~cache).astype(float); v = a * c
    for _ in range(12): c2 = c + np.bincount(e[:, 0], c[e[:, 1]], len(u)) + np.bincount(e[:, 1], c[e[:, 0]], len(u)); v2 = v + np.bincount(e[:, 0], v[e[:, 1]], len(u)) + np.bincount(e[:, 1], v[e[:, 0]], len(u)); m = c == 0; v = np.where(m & (c2 > 0), v2 / np.maximum(c2, 1), v); c = np.where(m & (c2 > 0), 1., c)
    a = np.where(c > 0, v, a)
    for _ in range(7): a = .5 * a + .5 * (np.bincount(e[:, 0], a[e[:, 1]], len(u)) + np.bincount(e[:, 1], a[e[:, 0]], len(u))) / np.maximum(q, 1)
    a = np.clip((a - .30) / .58, 0, 1); a = .34 + .66 * a; gros = np.bincount(l).argmax(); m_ = l == gros; C = A['COLOR_0'].copy(); f = np.ones(len(P)) if ou is None else ou; C[m_, 0] = np.round((255 * a[inv] * f + C[:, 0] * (1 - f))[m_]); p = g._m(nom + '_haut')[0]['primitives'][0]['attributes']; ac = g.J['accessors'][p['COLOR_0']]; p['COLOR_0'] = g._ajoute(C, 34962, ac['type'], True); print(nom, 'ombre', np.percentile(a[inv][m_], [1, 10, 50, 90]).round(2), 'cachés', int(cache.sum()))
def cotes(nom):
    """Un pull d'homme finit par un bord de côtes : il serre la taille sur six doigts de large, la maille bouffe juste au-dessus et retombe un peu sur lui. Pareil aux poignets. Ceux de MakeHuman s'arrêtaient net, ouverts comme une cloche."""
    J = np.load(os.path.dirname(os.path.abspath(__file__)) + f'/../data/pull_{nom}.npz')['J']; A, P, T = g.maille(nom + '_haut'); Ab, Pb, Tb = g.maille(nom + '_bas'); As, Ps, Ts = g.maille(nom + '_peau'); q = P[(np.abs(P[:, 0]) < .24) & (A['COLOR_0'][:, 2] < 200)]; yb = q[:, 1].min(); m = np.abs(Pb[:, 1] - yb - .03) < .03; zc = (Pb[m][:, 2].min() + Pb[m][:, 2].max()) / 2
    # où, dans quel sens finit le vêtement, sur quoi il serre, puis en mètres : hauteur des côtes, épaisseur, de combien il bouffe, retombe, la longueur du raccord, d'où part le rayon
    BOUTS = [((0, yb, zc), (0, -1., 0), (0, 0, 1.), arbre(Pb, Tb), .060, .0045, .012, .018, .11, .30, 'bas', lambda p: np.abs(p[:, 0]) < .24)]
    for sg, jf, jh in ((1, 7, 8), (-1, 13, 14)): ax = nrm(J[jh] - J[jf]); BOUTS.append((J[jh], ax, nrm(np.cross(ax, [0, 0, 1.])), arbre(Ps, Ts), .052, .0042, .006, .012, .08, .085, 'poignet', lambda p, sg=sg, ax=ax, o=J[jh], k=J[jf]: (p[:, 0] * sg > .24) & ((p - k) @ ax > .05) & (np.linalg.norm(p - o - ((p - o) @ ax)[:, None] * ax, axis=1) < .085)))
    pres = []
    for O, ax, e1, B, HB, EP, BO, RE, LO, RA, quoi, zone in BOUTS:
        O, ax = np.asarray(O, float), np.asarray(ax, float); e2 = np.cross(ax, e1); s_ = lambda p: (p - O) @ ax; fi_ = lambda p: np.arctan2((p - O) @ e2, (p - O) @ e1)
        def bout():   # le bord d'aujourd'hui, angle par angle
            A, P, T = g.maille(nom + '_haut'); u = np.unique(np.round(P, 5), axis=0, return_inverse=True)[1].ravel(); l = morceaux(P, T); e = np.sort(np.concatenate([u[T[:, [0, 1]]], u[T[:, [1, 2]]], u[T[:, [2, 0]]]]), 1); e, n = np.unique(e, axis=0, return_counts=True); X = np.zeros((u.max() + 1, 3)); X[u] = P; gr = np.zeros(len(X), bool); gr[u] = l == np.bincount(l).argmax(); b = np.unique(e[n == 1]); b = b[gr[b] & zone(X[b])]; b = b[s_(X[b]) > s_(X[b]).max() - .06]; f = fi_(X[b]); o = np.argsort(f); return f[o], s_(X[b])[o], A, P, T, u, X, gr
        for bas_, haut_, c_ in ((-.02, HB + .045, .016), (HB - .010, HB + .024, .0095)): fb, sb, *_ = bout(); h_ = lambda p: np.interp(fi_(p), fb, sb, period=2 * math.pi) - s_(p); affine(nom + '_haut', 0, 0, c_, lambda p: zone(p) & (h_(p) < haut_) & (h_(p) > bas_))   # plus fin au ras des côtes, là où la maille retombe
        fb, sb, A, P, T, u, X, gr = bout(); M = np.c_[np.ones(len(fb)), np.cos(fb), np.sin(fb)]; co = np.linalg.lstsq(M, sb, rcond=None)[0]; fi = fi_(X); h = np.interp(fi, fb, sb, period=2 * math.pi) - s_(X); fin = co[0] + co[1] * np.cos(fi) + co[2] * np.sin(fi); r = np.linalg.norm(X - O - s_(X)[:, None] * ax, axis=1); m = gr & zone(X) & (h < HB + LO) & (h > -.03)
        K = 120; an = np.arange(K) * 2 * math.pi / K; di = np.cos(an)[:, None] * e1 + np.sin(an)[:, None] * e2; hs = np.linspace(.0, HB, 6); R_ = [enveloppe(B, O + ax * (co[0] - k), di, RA) for k in hs]; ok = [i for i in range(6) if R_[i] is not None]; assert ok, (nom, quoi); R_ = np.array([R_[min(ok, key=lambda j: abs(j - i))] for i in range(6)]); print(nom, quoi, 'dessous mm', (R_[:, ::30] * 1000).round(0).tolist(), 'avant', (np.interp(an[::30], *[(lambda o: v[o])(np.argsort(fi[m & (h < .012)])) for v in (fi[m & (h < .012)] % (2 * math.pi), r[m & (h < .012)])], period=2 * math.pi) * 1000).round(0).tolist())
        R_ = np.maximum(R_, R_.mean(0) * .985)   # tricoté d'une seule largeur : il ne suit pas chaque creux
        def dessous(fi, h): i = np.clip(h / HB, 0, 1) * 5; a = np.minimum(i.astype(int), 4); f = i - a; k = (fi % (2 * math.pi)) / (2 * math.pi) * K; b = k.astype(int) % K; w = k - k.astype(int); v = lambda j: R_[j, b] * (1 - w) + R_[j, (b + 1) % K] * w; return v(a) * (1 - f) + v(a + 1) * f
        to = np.cos(fi)[:, None] * e1 * .15 + np.sin(fi)[:, None] * e2 * .15 + (0 if quoi == 'bas' else .7); n1, n2 = bruit(to / (.075 if quoi == 'bas' else .11), 5), bruit(to / .026, 6); s = h - HB; base = dessous(fi, h) + EP; haut_ = dessous(fi, np.full(len(h), HB)) + EP
        E = BO * (.45 + 1.1 * n1) + .35 * BO * (n2 - .5) * ss(.10, .01, s); Ro = np.maximum(r, haut_ + E * (1 - ss(.03, LO * .9, s))); r2 = np.where(s <= 0, base, haut_ + (Ro - haut_) * (1 - (1 - np.clip(s / .022, 0, 1)) ** 2)); r2 = r + (r2 - r) * ss(LO, LO * .75, s)
        d = RE * (.6 + .8 * n1) * ss(0, .012, s) * (1 - ss(.012, LO, s)); h2 = h - d; s2 = (fin * (1 - ss(.03, HB + LO, h)) + np.interp(fi, fb, sb, period=2 * math.pi) * ss(.03, HB + LO, h)) - h2
        Y = np.where(m[:, None], O + ax * s2[:, None] + (np.cos(fi)[:, None] * e1 + np.sin(fi)[:, None] * e2) * r2[:, None], X); pose_(nom, Y[u]); A, P, T = g.maille(nom + '_haut'); C = A['COLOR_0'].copy(); k = (m & (h < HB + .001))[u]; C[k, 2] = 128; C[(m & ~(h < HB + .001))[u], 2] = 0; p = g._m(nom + '_haut')[0]['primitives'][0]['attributes']; ty = lambda c: g.J['accessors'][p[c]]['type']; p['COLOR_0'] = g._ajoute(C, 34962, ty('COLOR_0'), True)
        # les côtes tombent d'aplomb : le long du bord, la place dans l'image ne dépend plus que de l'angle
        uv = A['TEXCOORD_0'].astype(float); il = connected_components(coo_matrix((np.ones(2 * len(T)), (np.r_[T[:, 0], T[:, 1]], np.r_[T[:, 1], T[:, 2]])), (len(P),) * 2), directed=False)[1]; hv, fv = h[u], fi[u]
        for c in np.unique(il[k]):
            q = k & (il == c); o = math.atan2(np.sin(fv[q]).mean(), np.cos(fv[q]).mean()); f = (fv - o + math.pi) % (2 * math.pi); r_ = (il == c) & m[u] & (np.abs(hv - HB) < .012)
            if r_.sum() < 6: continue
            o = np.argsort(f[r_]); x, y = f[r_][o], uv[r_, 0][o]; n = max(4, len(x) // 5); x, y = np.array([a.mean() for a in np.array_split(x, n)]), np.array([a.mean() for a in np.array_split(y, n)]); k0, k1 = (y[1] - y[0]) / (x[1] - x[0]), (y[-1] - y[-2]) / (x[-1] - x[-2]); x, y = np.r_[x[0] - 1, x, x[-1] + 1], np.r_[y[0] - k0, y, y[-1] + k1]; w = ss(HB + .002, HB - .012, hv[q]); uv[q, 0] = uv[q, 0] * (1 - w) + np.interp(f[q], x, y) * w
        p['TEXCOORD_0'] = g._ajoute(np.round(uv).clip(0, 65535).astype('<u2'), 34962, ty('TEXCOORD_0'), bool(g.J['accessors'][p['TEXCOORD_0']].get('normalized')))
        if quoi == 'bas': W = np.zeros((len(P), 256)); np.add.at(W, (np.arange(len(P))[:, None], A['_SI'].astype(int)), A['_SW'].astype(float)); W /= W.sum(1, keepdims=True); b = (m * ss(HB + .06, HB, h))[u]; i = b > 0; W[i] = W[i] * (1 - b[i][:, None]) + poids(P[i], Ab, Pb, 12) * b[i][:, None]; range_poids(nom + '_haut', W)   # il tient au pantalon
        pres.append((O, ax, e1, e2, co, HB, zone))
        print(nom, quoi, 'points', int(m.sum()), 'bouffe mm', np.percentile((r2 - haut_)[m & (s > .015) & (s < .03)] * 1000, [5, 50, 95]).round(1))
    # le col, un bourrelet d'un seul point dans l'image : des côtes en travers, comme en bas ; en miroir devant et derrière, pour ne pas avoir de raccord
    A, P, T = g.maille(nom + '_haut'); l = morceaux(P, T); c = l != np.bincount(l).argmax(); c &= A['COLOR_0'][:, 2] == 128; q = P[c]; o = (q.min(0) + q.max(0)) / 2; r = np.hypot(q[:, 0] - o[0], q[:, 2] - o[2]).mean(); uv = A['TEXCOORD_0'].copy(); uv[c, 0] = np.round((.10 + np.abs(np.arctan2(q[:, 0] - o[0], q[:, 2] - o[2])) * r * .55) * 65535); p = g._m(nom + '_haut')[0]['primitives'][0]['attributes']; ac = g.J['accessors'][p['TEXCOORD_0']]; p['TEXCOORD_0'] = g._ajoute(uv, 34962, ac['type'], bool(ac.get('normalized')))
    f = np.zeros(len(P))
    for O, ax, e1, e2, co, HB, zone in pres: fi = np.arctan2((P - O) @ e2, (P - O) @ e1); h = co[0] + co[1] * np.cos(fi) + co[2] * np.sin(fi) - (P - O) @ ax; f = np.maximum(f, zone(P) * ss(HB + .07, HB + .02, h))
    ombre(nom, f)
for nom in NOMS:
    cle = 'sangles_' + nom
    if g.J.get('extras', {}).get(cle): print(nom, ': déjà fait'); continue
    if nom in PULLS: cotes(nom); g.J.setdefault('extras', {})[cle] = 1; continue
    boutonne(nom); A, P, T = g.maille(nom + '_cuir'); lab = morceaux(P, T); Ab, Pb, Tb = g.maille(nom + '_bas'); Ah, Ph, Th = g.maille(nom + '_haut'); lh = morceaux(Ph, Th); gros = np.bincount(lh).argmax()
    tr = Th[lh[Th[:, 0]] == gros]; cu, me, vieux, (B, yc, H, EP, repere, zc, an_, sx_, face) = ceinture(nom, P, lab, np.concatenate([Pb, Ph]), np.concatenate([Tb, tr + len(Pb)])); nc = cu.n; W = np.zeros((nc, 256)); W[:, 0] = 1; W = [W]; rentre(nom, yc + H, zc, face, an_, sx_, EP); pantalon(nom, yc - H, H, EP, repere, sx_[-1]); Ah, Ph, Th = g.maille(nom + '_haut'); lh = morceaux(Ph, Th); gros = np.bincount(lh).argmax(); tr = Th[lh[Th[:, 0]] == gros]
    ce_ = lambda p: (lambda x: repere(x)[0] + repere(x)[2] * (p[1] - yc))(np.interp(math.atan2(p[0], p[2] - zc), an_, sx_)); r = bretelles(cu, P, lab, Ph, tr, yc + H, ce_)
    if r:
        vieux = vieux + r[0]; mt = lh == gros; Am = {k: v[mt] for k, v in Ah.items()}
        Vc = cu.fin()[0]; Q = Ph.copy(); n_ = 0   # la chemise s'écrase sous le cuir : là où elle passait devant, elle vient derrière
        for a, b, X, k in r[1]:
            R = Vc[a:a + len(X) * 8].reshape(-1, 8, 3); c_, w_, l_ = (R[:, 0] + R[:, 7]) / 2, nrm(R[:, 7] - R[:, 0]), np.linalg.norm(R[:, 7] - R[:, 0], axis=1) / 2; d_ = nrm(np.cross(np.gradient(c_, axis=0), w_)); d_ *= np.sign(((R[:, 3] - R[:, 0]) * d_).sum(1))[:, None]; j = cKDTree(c_).query(Q)[1]; v = Q - c_[j]; la, he = np.abs((v * w_[j]).sum(1)), (v * d_[j]).sum(1); lo = np.abs((v * np.cross(w_, d_)[j]).sum(1)); m = mt & (lo < .012) & (la < l_[j] + .022) & (he > -.0005) & (he < .035); f = np.where(la < l_[j] + .001, 1, ss(l_[j] + .022, l_[j] + .001, la)); Q[m] -= d_[j][m] * ((he + .0008) * f)[m, None]; n_ += int(m.sum())
        if n_: pose_(nom, Q); Ah, Ph, Th = g.maille(nom + '_haut'); print(nom, 'chemise écrasée sous les bretelles :', n_, 'points')
        Am = {k: v[mt] for k, v in Ah.items()}
        for a, b, X, k in r[1]:   # la bande suit la chemise qu'elle touche, d'une seule pièce en largeur
            w = poids(X, Am, Ph[mt])
            for _ in range(8): w[1:-1] = (w[:-2] + 2 * w[1:-1] + w[2:]) / 4
            w = np.repeat(w, k, 0); W.append(np.concatenate([w, w[:4]]) if len(X) == 30 else w)
    W = np.concatenate(W); V, N, C, F = cu.fin(); assert len(W) == len(V), (len(W), len(V)); o, w = quatre(W); print(nom, 'cuir', ecrit(nom + '_cuir', A, P, V, N, C, o, w, F, ~np.isin(lab, vieux)), 'neuf', len(V))
    A, P, T = g.maille(nom + '_metal'); V, N, C, F = me.fin(); W = np.zeros((len(V), 256)); W[:, 0] = 1; o, w = quatre(W); print(nom, 'métal', ecrit(nom + '_metal', A, P, V, N, C, o, w, F, np.zeros(len(P), bool)))
    ombre(nom); Ah = g.maille(nom + '_haut')[0]; r = poches(nom, Ah, Ph, Th, lh)   # la poche prend l'ombre de la chemise
    if r: vieux, t, UV = r; V, N, C, F = t.fin(); mt = lh == gros; o, w = quatre(poids(V, {k: v[mt] for k, v in Ah.items()}, Ph[mt])); print(nom, 'poches', ecrit(nom + '_haut', Ah, Ph, V, N, C, o, w, F, ~np.isin(lh, vieux), UV))
    g.J.setdefault('extras', {})[cle] = 1
def moustache(nom):
    """La moitié gauche de la moustache de Gaspard regardait vers l'intérieur : au soleil, elle était noire. On retourne ces poils."""
    A, P, T = g.maille(nom); l = morceaux(P, T); N = A['NORMAL'].copy(); m = np.bincount(l, N[:, 2].astype(float)) < 0; N[m[l], :3] *= -1; f = m[l[T[:, 0]]]; T = T.copy(); T[f] = T[f][:, ::-1]
    p = g._m(nom)[0]['primitives'][0]; ac = g.J['accessors'][p['attributes']['NORMAL']]; p['attributes']['NORMAL'] = g._ajoute(N[:, :3], 34962, ac['type'], True); p['indices'] = g._ajoute(T.reshape(-1).astype('<u2'), 34963, 'SCALAR'); print(nom, int(m.sum()), 'poils retournés sur', len(m))
if len(sys.argv) < 3 and not g.J.get('extras', {}).get('Leon_repris'): ombre('Leon'); moustache('Leon_poil'); g.J.setdefault('extras', {})['Leon_repris'] = 1   # la veste de Gaspard n'a pas de ceinture ; l'entaille de ses coudes, repassée, gardait son ombre
g.sauve(sys.argv[1])
