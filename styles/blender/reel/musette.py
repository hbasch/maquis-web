# musette.py <sortie.glb> [cle=valeur…] : la musette de l'armée, modèle 1892, celle que tout le monde porte encore en 1943.
# D'après les exemplaires décrits par les collectionneurs : une seule pièce de toile repliée, dos, devant et rabat court ; la sangle de chanvre, large de trois centimètres, fait tout le tour, cousue sur les côtés et le fond ;
# deux boutons de zinc estampés tiennent le rabat. Le patron est cousu à plat, rempli (un pain, une boîte, du linge roulé), pendu par ses deux coins, et la toile tombe toute seule.
# Repère de three.js : x à droite, y vers le haut, z vers nous, le dos en z = 0, le haut en y = 0. Couleurs : x creux, y distance à la couture (sur 4 cm), z sorte (0 toile, .25 rabat, .5 sangle, 1 boutons). uv : la place sur le patron, en mètres.
import sys, os, math, subprocess, numpy as np
ss_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
OUT = sys.argv[1]; O = {k: float(v) for k, v in (a.split('=') for a in sys.argv[2:])}; o = lambda k, d: O.get(k, d)
W, H, E = .155, .27, .017   # demi-largeur, hauteur, demi-largeur de la sangle qui fait le tour
pas = o('pas', .0060); nx = int(round(2 * W / pas / 2)) * 2; ny = int(round(H / pas)); nz = 6; RAB = o('rabat', .108); BOUTON = (.088, .020)   # le rabat devant ; un bouton : de part et d'autre du milieu, au-dessus du bord
# le patron : V les points, F les cases, et pour chaque coin de case sa place (u, v), sa distance à la couture et sa sorte
V, idx, F, UV, DI, SO = [], {}, [], [], [], []
def p(x, y, z):
    k = (round(x, 5), round(y, 5), round(z, 5))
    if k not in idx: idx[k] = len(V); V.append(k)
    return idx[k]
def case(q, uv, d, s): F.append(q); UV.append(uv); DI.append(d); SO.append(s)
X = np.linspace(-W, W, nx + 1); Y = np.linspace(0, -H, ny + 1); Z = np.linspace(-E, E, nz + 1)
bord = lambda x, y: min(W - abs(x), H + y)   # la distance au tour cousu
for i in range(nx):
    for j in range(ny):
        for z, sens in ((E, 1), (-E, -1)):
            c = [(X[i], Y[j]), (X[i], Y[j + 1]), (X[i + 1], Y[j + 1]), (X[i + 1], Y[j])][::sens]; case([p(x, y, z) for x, y in c], c, [bord(x, y) for x, y in c], 0)
tour = [(-W, y) for y in Y] + [(x, -H) for x in X[1:]] + [(W, y) for y in Y[::-1][1:]]; lon = np.r_[0, np.cumsum([math.dist(a, b) for a, b in zip(tour, tour[1:])])]
for a in range(len(tour) - 1):
    for k in range(nz):
        c = [(a, k + 1), (a, k), (a + 1, k), (a + 1, k + 1)]; case([p(*tour[i], Z[m]) for i, m in c], [(Z[m], lon[i]) for i, m in c], [E - abs(Z[m]) for _, m in c], .5)
nb = len(V)
# le rabat part du haut du dos, passe par-dessus l'ouverture et retombe devant ; un rien plus large que le sac
RP = o('dessus', .062); nr = int(round((RP + RAB) / pas)); lg = np.linspace(0, RP + RAB, nr + 1); lig = [[p(x, 0, -E) for x in X]]; YZ = [(0., -E)]
for l in lg[1:]:
    if l < RP: t = l / RP * math.pi; y, z = .016 * math.sin(t), -E + (2 * E + .016) * (1 - math.cos(t)) / 2
    else: y, z = -(l - RP), E + .016
    YZ.append((y, z)); lig.append([len(V) + i for i in range(nx + 1)]); V += [(x * 1.012, y, z) for x in X]
for a in range(nr):
    for i in range(nx): c = [(a, i), (a + 1, i), (a + 1, i + 1), (a, i + 1)]; case([lig[r][k] for r, k in c], [(X[k], RP + RAB - lg[r]) for r, k in c], [min(W - abs(X[k]), RP + RAB - lg[r]) for r, k in c], .25)
V = np.array(V, float); V0 = V.copy(); z0 = E + .010; V[:, 2] += z0; V0[:, 2] += z0; r = np.random.default_rng(int(o('graine', 5))); V = V + r.normal(0, .0007, V.shape)
pres = lambda x, l: (int(np.argmin(np.abs(X - x))), int(np.argmin(np.abs(lg - l))))
att = []   # chaque bouton : le rabat tiré contre le devant
for s in (-1, 1):
    i, a = pres(s * BOUTON[0], RP + RAB - BOUTON[1]); y = -(RAB - BOUTON[1]) - o('serre', .006); j = int(np.argmin(np.abs(Y - y)))
    for di in (-1, 0, 1): att.append((lig[a][i + di], idx[(round(X[i + di], 5), round(Y[j], 5), round(E, 5))]))
pin = np.zeros(len(V)); coins = [i for k, i in idx.items() if abs(abs(k[0]) - W) < 1e-4 and k[1] > -.020]; pin[coins] = 1
# ce qu'il y a dedans : une boule de pain, une boîte de fer, du linge roulé ; ils gonflent et descendent pendant la chute : [centre, rayons, exposant, d'où, jusqu'où, épaisseur au départ]
zc = z0 + .002; bas = -H + .002; G = [o('g1', .054), o('g2', .044), o('g3', .030)]
dedans = [[-.052, bas + .072, zc, .080, .072, G[0], 2.5, .030, o('leste', -.004), .3], [.078, bas + .062, zc, .058, .062, G[1], 5., .030, o('leste', -.004), .3], [.016, bas + .160, zc - .002, .096, .030, G[2], 2.3, .020, 0, .3]]
def tombe():
    """La toile tombe avec toile.cpp : les fils à leur longueur de coupe, les biais mous, la toile qui résiste un peu quand on la plie, les ourlets plus raides."""
    f_, ar, vus = [], {}, set(); D2 = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])
    fronce = o('fronce', .06); alea = np.random.default_rng(11); raide = o('plie', .05); biais = o('biais', .10); pousse = o('pousse', .35)
    for q, uv, d, s in zip(F, UV, DI, SO):
        for k in range(4): a, b = q[k], q[(k + 1) % 4]; e = (min(a, b), max(a, b)); ar.setdefault(e, []).append((q, uv, d, s, k))
    # une toile qui a servi garde ses froissures : par places, elle est un rien plus longue ou plus courte que sa coupe
    ph = [(alea.normal(0, 1, 2) * 2 * math.pi / o('ride', .05), alea.random() * 6.28, alea.random() * 6.28) for _ in range(14)]; use = o('use', .045)
    frois = lambda u, v, s: use * sum(math.sin(k_[0] * u + k_[1] * v + (p1 if s else p2)) for k_, p1, p2 in ph) / 2.6 if s < .5 else 0.
    pli, bia, fil = [], [], []
    for e, l in ar.items():
        q, uv, d, s, k = l[0]; L_ = D2(uv[k], uv[(k + 1) % 4]); cousu = len(l) == 2 and l[0][3] != l[1][3] and .5 in (l[0][3], l[1][3]); libre = len(l) == 1 or (s == .25 and l[1][3] == .25 and max(d[k], d[(k + 1) % 4]) < .011 and abs(d[k] - d[(k + 1) % 4]) < 1e-4)
        m_ = [(uv[k][i] + uv[(k + 1) % 4][i]) / 2 for i in (0, 1)]; fil.append((*e, L_ * (1 + frois(*m_, s) - (fronce if cousu else fronce * .55 if libre else 0) * (.55 + .9 * alea.random())), 1., pousse))   # une vieille couture a rétréci plus que la toile : elle fronce
        if len(l) == 2 and l[0][3] == l[1][3]:
            for bout in (0, 1):   # de part et d'autre du bord commun : une case plus une case, à plat
                r_ = []
                for q, uv, d, s, k in l:
                    i = k if q[k] == e[bout] else (k + 1) % 4; j = (i - 1) % 4 if i == k else (i + 1) % 4; r_.append((q[j], D2(uv[i], uv[j]), d[i]))
                (j1, l1, d1), (j2, l2, d2) = r_; cle = (min(j1, j2), max(j1, j2))
                if cle not in vus: vus.add(cle); pli.append((*cle, l1 + l2, 0., min(.9, raide * (6 if s == .5 else 3 if d1 < .013 and s == .25 else 1))))
    for q, uv, d, s in zip(F, UV, DI, SO):
        for a, b in ((0, 2), (1, 3)): bia.append((q[a], q[b], D2(uv[a], uv[b]), biais * (4 if s == .5 else 1), biais * (4 if s == .5 else 1)))
    tous = pli + bia + fil + [(a, b, .0045, 1., 0.) for a, b in att]; w = np.where(pin > 0, 0., 1.).astype('f4'); but = V.copy(); but[coins, 0] = V0[coins, 0] * (1 - o('rentre', .05)); but[coins, 2] = .0075 + (V0[coins, 2] - z0) * o('coin', .12)   # la bretelle couche les deux coins contre le corps, et passe devant eux
    t = np.zeros(len(tous), np.dtype([('a', '<i4'), ('b', '<i4'), ('l', '<f4'), ('t', '<f4'), ('c', '<f4')])); [t.__setitem__(i, x) for i, x in enumerate(tous)]
    im, ss = int(o('n', 70)), int(o('ss', 110)); ici = os.path.dirname(os.path.abspath(__file__)); prog = os.environ.get('TOILE', '/tmp/toile'); e, r_ = OUT + '.ent', OUT + '.sor'
    if not os.path.exists(prog): subprocess.run(['g++', '-std=c++17', '-O3', '-march=native', '-fopenmp', ici + '/toile.cpp', '-o', prog], check=True)
    with open(e, 'wb') as h: h.write(np.array([len(V), len(t), len(dedans), im, ss, 0, 0, 0], '<i4').tobytes() + np.array([9.81, o('epais', .0060), o('frotte', .25), o('air', 2.5), .002, .30, .55] + [0] * 9, '<f4').tobytes() + V.astype('<f4').tobytes() + V0.astype('<f4').tobytes() + but.astype('<f4').tobytes() + w.tobytes() + t.tobytes() + np.array(dedans, '<f4').tobytes())
    subprocess.run([prog, e, r_], check=True); P = np.fromfile(r_, '<f4').reshape(-1, 3).astype(float); os.remove(e); os.remove(r_); return P
def normales(P): 
    n = np.zeros_like(P)
    for f in F:
        for k in range(len(f)): a, b, c = P[f[k]], P[f[(k + 1) % len(f)]], P[f[k - 1]]; n[f[k]] += np.cross(b - a, c - a)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def lisse(P, k):
    E_ = np.unique(np.sort(np.array([(a, b) for f in F for a, b in zip(f, f[1:] + f[:1])]), 1), axis=0); n = np.bincount(E_.ravel(), minlength=len(P))[:, None]
    for _ in range(k):
        for w in (.5, -.52): s = np.zeros_like(P); np.add.at(s, E_[:, 0], P[E_[:, 1]]); np.add.at(s, E_[:, 1], P[E_[:, 0]]); P = P + w * (s / np.maximum(n, 1) - P)
    return P
P = lisse(tombe(), int(o('lisse', 2))); N = normales(P); print(len(P), 'points', len(F), 'cases ; épaisseur', round(float(P[:, 2].max()), 3), 'haut', round(float(P[:, 1].max()), 3))
if o('brut', 0): np.savez(OUT.replace('.glb', '_brut.npz'), P=P, F=np.array(F), SO=np.array(SO))
def creux(P, N, F, rayons=56, loin=.16):
    """La part du ciel qu'un point voit devant lui, le mur compris."""
    import bpy; from mathutils import Vector; from mathutils.bvhtree import BVHTree   # bpy apporte mathutils
    T = BVHTree.FromPolygons([Vector(p) for p in P], [list(f) for f in F]); r = np.random.default_rng(3); D = r.normal(size=(rayons, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); A = np.zeros(len(P))
    for i, (p, m) in enumerate(zip(P, N)):
        s = w = 0
        for d in D:
            d = d if d @ m > 0 else -d; c = d @ m; w += c; h = T.ray_cast(Vector(p + m * .003 + d * .0015), Vector(d), loin); q = 1. if h[0] is None else h[3] / loin * .8
            if d[2] < -1e-3 and -p[2] / d[2] < loin: q = min(q, max(0., -p[2] / d[2]) / loin * .8)
            s += c * q
        A[i] = s / w
    return A
A = creux(P, N, F); M = []   # les morceaux prêts : places, normales, uv, couleurs, triangles
def morceau(P, N, U, C, T): M.append((np.asarray(P, float), np.asarray(N, float), np.asarray(U, float), np.asarray(C, float), np.asarray(T, int).reshape(-1, 3)))
# la toile et la sangle : un point par place sur le patron, la même normale de part et d'autre d'une couture
vus, pP, pN, pU, pC, tr = {}, [], [], [], [], []
def pt(i, uv, d, s):
    k = (i, s, round(uv[0], 4), round(uv[1], 4))
    if k not in vus: vus[k] = len(pP); pP.append(P[i]); pN.append(N[i]); pU.append(uv); pC.append((A[i], min(1, d / .04), s))
    return vus[k]
for q, uv, d, s in zip(F, UV, DI, SO):
    a = [pt(*x, s) for x in zip(q, uv, d)]; c = [P[i] for i in q]; t = ((0, 1, 2), (0, 2, 3)) if np.linalg.norm(c[0] - c[2]) < np.linalg.norm(c[1] - c[3]) else ((0, 1, 3), (1, 2, 3)); tr += [[a[k] for k in x] for x in t]
morceau(pP, pN, pU, pC, tr)
# l'épaisseur de l'ourlet : le bord libre se retourne vers l'intérieur
ar = {}; [ar.setdefault((q[k], q[(k + 1) % 4]), (uv[k], uv[(k + 1) % 4], s)) for q, uv, s in zip(F, UV, SO) for k in range(4)]; bP, bN, bU, bC, bT = [], [], [], [], []
for (a, b), (ua, ub, s) in ar.items():
    if (b, a) in ar: continue
    m = np.cross(P[b] - P[a], N[a] + N[b]); m /= np.linalg.norm(m) + 1e-12; k = len(bP); ep = .0030; bP += [P[a], P[b], P[b] - N[b] * ep, P[a] - N[a] * ep]; bN += [m] * 4; bU += [ua, ub, ub, ua]; bC += [(A[a] * .95, 0, s), (A[b] * .95, 0, s), (A[b] * .6, 0, s), (A[a] * .6, 0, s)]; bT += [[k + 1, k, k + 3], [k + 1, k + 3, k + 2]]
morceau(bP, bN, bU, bC, bT)
# les boutons de zinc, sur le rabat
for s in (-1, 1):
    i, a = pres(s * BOUTON[0], RP + RAB - BOUTON[1]); v = lig[a][i]; n = N[v]; c = P[v] + n * .0006; u = np.cross([0, 1., 0], n); u /= np.linalg.norm(u); w = np.cross(n, u); R_, H_ = .0088, .0024; k = 18; bp, bn, bu = [], [], []
    for q, h, pente in ((1., 0., 1.), (1., H_ * .55, .85), (.93, H_, .35), (.80, H_ * .92, -.35), (.66, H_ * .66, -.1), (.0, H_ * .60, 0.)):
        for t in np.arange(k) * 2 * math.pi / k: e = u * math.cos(t) + w * math.sin(t); bp.append(c + e * R_ * q + n * h); m = e * pente + n * math.sqrt(max(0, 1 - pente ** 2)); bn.append(m); bu.append((math.cos(t) * R_ * q, math.sin(t) * R_ * q))
    T = [[a_ * k + i_, a_ * k + (i_ + 1) % k, (a_ + 1) * k + (i_ + 1) % k] for a_ in range(5) for i_ in range(k)] + [[a_ * k + i_, (a_ + 1) * k + (i_ + 1) % k, (a_ + 1) * k + i_] for a_ in range(5) for i_ in range(k)]; morceau(bp, bn, bu, [(min(1, A[v] + .1), 0, 1.)] * len(bp), T)
# la bretelle d'une musette pendue : elle sort des deux coins, tourne à plat contre le mur, et se serre sur le clou, à HC au-dessus du haut
HC = .235; bout = [P[[i for i in coins if V0[i, 0] * s > 0 and abs(V0[i, 1]) < 1e-6]].mean(0) for s in (-1, 1)]; clou = np.array([0, HC, .040]); q = 15   # le premier pas dépasse 12 mm : reel/musette.js retire tout ce qui monte plus haut
for s in (0, 1):
    a = bout[s]; bp, bn, bu, bc, bt = [], [], [], [], []; l = np.linalg.norm(clou - a)
    for k in range(q + 1):
        t = k / q; c = a + (clou - a) * t + np.array([(1 if s else -1) * .010 * math.sin(math.pi * t), 0, .020 * math.sin(math.pi * t)]); d = clou - a; d = d / np.linalg.norm(d); tour_ = (math.pi / 2) * (1 - ss_(0, .35, t)) + (math.pi / 2) * .9 * ss_(.80, 1, t); plat = np.cross(d, [0, 0, 1.]); plat /= np.linalg.norm(plat); large = plat * math.cos(tour_) + np.array([0, 0, 1.]) * math.sin(tour_) * (1 if s else -1); n = np.cross(large, d); n = n * (1 if n[2] >= 0 else -1); dl = E * (1 - .30 * ss_(.82, 1, t))
        for m in (-1, 1): bp.append(c + large * dl * m); bn.append(n); bu.append((E * m, t * l)); bc.append((.55 + .35 * t, 1, .5))
        if k: b = (k - 1) * 2; bt += [[b, b + 1, b + 3], [b, b + 3, b + 2]]
    morceau(bp, bn, bu, bc, bt)
P_, N_, U_, C_ = (np.concatenate([m[k] for m in M]) for k in range(4)); b = np.cumsum([0] + [len(m[0]) for m in M]); T_ = np.concatenate([m[4] + k for m, k in zip(M, b)]); N_ = N_ / (np.linalg.norm(N_, axis=1, keepdims=True) + 1e-12)
import json, struct   # le fichier : places en mètres, normales sur 8 bits, place sur le patron et couleurs
def ecrit(chemin, nom, P, N, U, C, T):
    bin_, vues, acc = b'', [], []
    for a, cible, ct, ty, no in ((P.astype('<f4'), 34962, 5126, 'VEC3', 0), (np.c_[np.round(np.clip(N, -1, 1) * 127), np.zeros(len(N))].astype('i1'), 34962, 5120, 'VEC3', 1), (U.astype('<f4'), 34962, 5126, 'VEC2', 0), (np.c_[np.round(np.clip(C, 0, 1) * 255), np.full(len(C), 255)].astype('u1'), 34962, 5121, 'VEC4', 1), (T.astype('<u2').ravel(), 34963, 5123, 'SCALAR', 0)):
        o_ = a.tobytes(); vues.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(o_), 'target': cible, **({'byteStride': 4} if ct == 5120 else {})}); acc.append({'bufferView': len(vues) - 1, 'componentType': ct, 'count': len(a), 'type': ty, **({'normalized': True} if no else {}), **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if len(acc) == 0 else {})}); bin_ += o_ + b'\0' * (-len(o_) % 4)
    J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': nom}], 'meshes': [{'name': nom, 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'COLOR_0': 3}, 'indices': 4}]}], 'accessors': acc, 'bufferViews': vues, 'buffers': [{'byteLength': len(bin_)}]}
    t = json.dumps(J, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); open(chemin, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(bin_)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(bin_), b'BIN\0') + bin_)
ecrit(OUT, 'musette', P_, N_, U_, C_, T_); print('musette', len(P_), 'points', len(T_), 'triangles', P_.min(0).round(3), P_.max(0).round(3), os.path.getsize(OUT), 'octets')
