# pendus.py <sortie.glb> [cle=valeur…] : ce qui pend aux clous de l'abri, deux manteaux et une musette. Le patron est cousu à plat, jeté contre le mur, et il tombe tout seul.
# Repère de three.js : x à droite, y vers le haut, z vers nous, le clou en (0, 0, 0), le mur derrière z = 0. Couleurs de points : x creux, y ton, z sorte (0 drap, .5 col et rabats, 1 boutons).
import sys, math, time, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT = sys.argv[1]; O = {k: float(v) for k, v in (a.split('=') for a in sys.argv[2:])}; o = lambda k, d: O.get(k, d)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def scene(): bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.fps = 24; S.gravity = (0, -9.81, 0); return S
def maille(S, n, V, F): me = bpy.data.meshes.new(n); me.from_pydata([tuple(map(float, v)) for v in V], [], [list(map(int, f)) for f in F]); ob = bpy.data.objects.new(n, me); S.collection.objects.link(ob); return ob
def lu(ob): e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); return P.reshape(-1, 3).astype(float)
def tombe(V, F, pin, N, corps=(), repos=None, **k):
    """Le tissu V, F, tenu où pin vaut 1, tombe contre le mur ; corps : ce qu'il touche ; repos : la forme cousue, si elle n'est pas celle du départ."""
    S = scene(); d = maille(S, 'drap', V, F); g = d.vertex_groups.new(name='pin'); [g.add([int(i)], float(pin[i]), 'ADD') for i in np.where(pin > 0)[0]]
    mur = maille(S, 'mur', [(-3, -4, 0), (3, -4, 0), (3, 2, 0), (-3, 2, 0)], [(0, 1, 2, 3)]); obs = [mur] + [maille(S, 'corps', *c) for c in corps]
    for b in obs: b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .004; b.collision.cloth_friction = 8; b.collision.use_culling = False
    m = d.modifiers.new('drap', 'CLOTH'); s = m.settings; s.quality = int(k.get('q', 6)); s.mass = k.get('masse', .5); s.vertex_group_mass = 'pin'; s.pin_stiffness = 5; s.tension_stiffness = s.compression_stiffness = k.get('tend', 18); s.shear_stiffness = k.get('cis', 6); s.bending_stiffness = k.get('plie', 3.); s.tension_damping = s.compression_damping = 8; s.shear_damping = 5; s.bending_damping = .6; s.air_damping = 1.5
    if repos is not None: d.shape_key_add(name='Basis'); r = d.shape_key_add(name='repos'); r.data.foreach_set('co', repos.astype('f4').ravel()); r.value = 0; s.rest_shape_key = r
    c = m.collision_settings; c.distance_min = .004; c.collision_quality = 3; c.use_self_collision = True; c.self_distance_min = k.get('epais', .006); c.self_friction = 6; m.point_cache.frame_start = 1; m.point_cache.frame_end = N; S.frame_end = N; t = time.time(); A = None
    for f in range(1, N + 1):
        S.frame_set(f)
        if f in (N // 2, N - 8, N): P = lu(d); print('  image', f, round(time.time() - t, 1), 's', P.min(0).round(2), P.max(0).round(2), 'bouge', None if A is None else round(float(np.linalg.norm(P - A, axis=1).max()), 4), flush=True); A = P
    return A
def patron(pas, L, demi, evase, manche, larg, pente, col, enc=(.085, .105)):
    """Un manteau à plat, dos et devant cousus par le bord. L : longueur ; demi : demi-largeur ; evase : en plus au bas ; manche : longueur ; larg : hauteur de la manche ; pente : celle des épaules ; col : hauteur du col."""
    nx = int(round((demi + manche) / pas)); ny = int(round(L / pas)); im = int(round(demi / pas)); jm = int(round(larg / pas)); V = []; idx = {}; F = []; sorte = []
    dans = lambda i, j: j >= 0 and (i < im and -im <= i and j < ny) or j >= 0 and ((i >= im or i < -im) and -nx <= i < nx and j < jm)   # case (i, j) : colonne depuis le milieu, rangée depuis le haut
    trou = lambda i, j, f: abs(i + .5) * pas < enc[0] and j * pas < (enc[1] if f else .02)
    def bord(i, j): return not all(dans(a, b) for a, b in ((i, j), (i - 1, j), (i, j - 1), (i - 1, j - 1)))
    def cousu(i, j):   # le bas, le bout des manches et l'encolure restent ouverts
        if not bord(i, j): return False
        if j == ny or abs(i) == nx: return j == 0 if abs(i) == nx else abs(i) == im
        return True
    def pt(i, j, f):
        fente = f and i == 0; k = (i, j, 'c' if cousu(i, j) and not ((abs(i) - .5) * pas < enc[0] - pas and j == 0) else f)
        def fait(kk, dx=0.):
            if kk not in idx:
                x, y = i * pas, -j * pas; a = abs(x); y -= math.tan(pente) * max(0., a - .07) ** 1.0; k_ = 1 + evase * (j / ny) ** 1.2 * (a <= demi + 1e-6); d = 0 if kk[2] == 'c' else (.075 if a < demi else .045) * (1 if f else -1) * min(1., math.sqrt(max(0., 1 - (min(a, demi) / demi) ** 2)) + .35)
                V.append((x * k_ + dx, y, d)); idx[kk] = len(V) - 1; sorte.append(0.)
            return idx[kk]
        return k, fait, fente
    def coin(i, j, f, cote):
        k, fait, fente = pt(i, j, f); return fait((i, j, 'g' if cote < 0 else 'd'), -.004 if cote < 0 else .004) if fente else fait(k)
    for f in (0, 1):
        for i in range(-nx, nx):
            for j in range(ny):
                if not dans(i, j) or trou(i, j, f): continue
                c = -1 if i < 0 else 1; q = [coin(i, j, f, c), coin(i, j + 1, f, c), coin(i + 1, j + 1, f, c), coin(i + 1, j, f, c)]; F.append(q if f else q[::-1])
    V = np.array(V); F = [list(dict.fromkeys(f)) for f in F]
    # l'encolure : le bord libre le plus haut, de la fente à la fente ; le col y est monté, rabattu vers l'extérieur
    n = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): n[(a, b)] = 1
    libre = {a: b for a, b in n if (b, a) not in n}; dep = [i for kk, i in idx.items() if kk[2] in ('g', 'd') and i in libre]; ch = None
    haut = lambda i: abs(V[i, 0]) < enc[0] + pas * 1.2 and V[i, 1] > -enc[1] - pas * 1.2
    for s in dep:
        l = [s]
        while libre.get(l[-1]) is not None and haut(libre[l[-1]]) and libre[l[-1]] != s: l.append(libre[l[-1]])
        if ch is None or len(l) > len(ch): ch = l
    V = list(map(tuple, V)); m = max(2, int(round(col / pas * 1.3))); av = ch; cx = np.mean([V[i] for i in ch], 0)
    for r in range(1, m + 1):
        l = []
        for i in ch: p = np.array(V[i]); d = p - cx; d[1] = 0; d /= np.linalg.norm(d) + 1e-9; t = r / m; l.append(len(V)); V.append(tuple(p + np.array([0, 1, 0]) * col * (t if t < .5 else 1.0 - t) * 1.6 + d * (.010 + .045 * t))); sorte.append(.5)
        for a in range(len(ch) - 1): F.append([av[a + 1], av[a], l[a], l[a + 1]])
        av = l
    dos = [i for i in ch if V[i][2] < 0 and abs(V[i][0]) < pas * 1.1]; print('  points', len(V), 'cases', len(F), 'encolure', len(ch), 'tenus', len(dos)); return np.array(V), F, np.array(sorte), idx, dos, ch
def creux(V, F, rayons=48, loin=.30, plan=True):
    """L'ombre des plis : la part du ciel qu'un point voit devant lui, le mur compris."""
    n = np.zeros_like(V)
    for f in F: a, b, c = V[f[0]], V[f[1]], V[f[-1]]; q = np.cross(b - a, c - a); n[f] += q
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; T = BVHTree.FromPolygons([Vector(v) for v in V], [list(f) for f in F]); r = np.random.default_rng(3); D = r.normal(size=(rayons, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); A = np.zeros(len(V))
    for i, (p, m) in enumerate(zip(V, n)):
        m = m if m[2] > -.2 or not plan else m; s = 0; w = 0
        for d in D:
            d = d if d @ m > 0 else -d; c = d @ m; w += c; h = T.ray_cast(Vector(p + m * .004 + d * .002), Vector(d), loin); q = 1. if h[0] is None else h[3] / loin * .8
            if plan and d[2] < -1e-3 and -p[2] / d[2] < loin: q = min(q, max(0., -p[2] / d[2]) / loin * .8)
            s += c * q
        A[i] = s / w
    return A, n
def lisse(V, F, k=2):
    E = np.unique(np.sort(np.array([(a, b) for f in F for a, b in zip(f, f[1:] + f[:1])]), 1), axis=0); n = np.bincount(E.ravel(), minlength=len(V))[:, None]
    for _ in range(k):
        for w in (.5, -.52): s = np.zeros_like(V); np.add.at(s, E[:, 0], V[E[:, 1]]); np.add.at(s, E[:, 1], V[E[:, 0]]); V = V + w * (s / np.maximum(n, 1) - V)
    return V
def ourlet(V, F, A, ep):   # l'épaisseur du drap sur les bords libres
    n = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): n[(a, b)] = 1
    B = [(a, b) for a, b in n if (b, a) not in n]; m = {}; V, A, F = list(V), list(A), list(F); nn = np.zeros((len(V), 3))
    for f in F: a, b, c = (np.asarray(V[f[k]]) for k in (0, 1, -1)); nn[f] += np.cross(b - a, c - a)
    nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
    for i in sorted({i for e in B for i in e}): m[i] = len(V); V.append(np.asarray(V[i]) - nn[i] * ep); A.append(A[i] * np.array([.75, 1, 1]))
    for a, b in B: F.append([b, a, m[a], m[b]])
    return np.array(V), F, np.array(A)
def disque(c, n, r, e, k=10):
    n = n / np.linalg.norm(n); u = np.cross(n, [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(n, u); V = []; F = []
    for q, h in ((1., 0.), (1., e * .7), (.86, e), (.45, e * .72)): V += [c + (u * math.cos(t) + v * math.sin(t)) * r * q + n * h for t in np.arange(k) * 2 * math.pi / k]
    for a in range(3): F += [[a * k + i, a * k + (i + 1) % k, (a + 1) * k + (i + 1) % k, (a + 1) * k + i] for i in range(k)]
    F.append([3 * k + i for i in range(k)]); return np.array(V), F
def pose(L, V, F, A): b = sum(len(x[0]) for x in L); L.append((V, [[i + b for i in f] for f in F], A))
def manteau(nom, graine, N=110, **k):
    print(nom); pas = o('pas', .020); V, F, so, idx, dos, ch = patron(pas, **k); r = np.random.default_rng(graine); V0 = V.copy(); V = V + r.normal(0, .0015, V.shape); hb = V[dos].mean(0); V -= [hb[0], hb[1], 0]; V0 -= [hb[0], hb[1], 0]; V[:, 2] += .115; V0[:, 2] += .115
    a = math.radians(6 * (-1) ** graine); pin = np.zeros(len(V)); pin[dos] = 1; V[dos, 2] = .030; V[dos, 0] *= .35   # la bride, serrée sur le clou
    ij = {v: kk for kk, v in idx.items()}; P = tombe(V, F, pin, N, repos=V0, masse=.55, plie=o('plie', 4.), tend=20, cis=7, epais=.007); P = lisse(P, F, 1); A = np.zeros((len(P), 3)); A[:, 0], n = creux(P, F); A[:, 1] = graine * .37 % 1; A[:, 2] = so; L = []
    B, G, C = ourlet(P, F, A, .004); pose(L, B, G, C)
    # boutons le long du devant gauche, rabats de poches
    ny = int(round(k['L'] / pas))
    for q in (.16, .32, .48, .64):
        i = idx.get((-1, int(q * ny), 1)); 
        if i is not None: c, f = disque(P[i] + n[i] * .001, n[i], .0115, .004); pose(L, c, f, np.tile([A[i, 0], .5, 1.], (len(c), 1)))
    im = int(round(k['demi'] / pas))
    for s in (-1, 1):
        c0, c1 = sorted((s * int(im * .30), s * int(im * .82))); j0 = int(.56 * ny); g = {}; Vp = []; Fp = []; Ap = []
        for i in range(c0, c1 + 1):
            for j in range(j0, j0 + 4):
                v = idx.get((i, j, 1)); 
                if v is None: continue
                e = .0055 + .003 * (j - j0) / 3; b_ = i in (c0, c1) or j == j0 + 3; g[(i, j)] = len(Vp); Vp.append(P[v] + n[v] * e); Ap.append([A[v, 0] * (.8 if b_ else 1), A[v, 1], .5])
        Fp = [[g[(i, j)], g[(i, j + 1)], g[(i + 1, j + 1)], g[(i + 1, j)]] for i in range(c0, c1) for j in range(j0, j0 + 3) if all(q in g for q in ((i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)))]
        if Fp: B, G, C = ourlet(np.array(Vp), Fp, np.array(Ap), .006); pose(L, B, G, C)
    return nom, np.concatenate([x[0] for x in L]), [f for x in L for f in x[1]], np.concatenate([x[2] for x in L])
def musette():
    print('musette'); w, h, e = .155, .27, .045; nx, ny, nz = 18, 16, 5; V = []; idx = {}; F = []
    def p(x, y, z): k = (round(x, 4), round(y, 4), round(z, 4)); return idx.setdefault(k, len(idx))
    X = np.linspace(-w, w, nx + 1); Y = np.linspace(0, -h, ny + 1); Z = np.linspace(-e, e, nz + 1)
    for i in range(nx):
        for j in range(ny): F.append([p(X[i], Y[j], e), p(X[i], Y[j + 1], e), p(X[i + 1], Y[j + 1], e), p(X[i + 1], Y[j], e)]); F.append([p(X[i + 1], Y[j], -e), p(X[i + 1], Y[j + 1], -e), p(X[i], Y[j + 1], -e), p(X[i], Y[j], -e)])
        for k in range(nz): F.append([p(X[i], -h, Z[k + 1]), p(X[i], -h, Z[k]), p(X[i + 1], -h, Z[k]), p(X[i + 1], -h, Z[k + 1])])
    for s in (-1, 1):
        for j in range(ny):
            for k in range(nz): q = [p(s * w, Y[j], Z[k + 1]), p(s * w, Y[j], Z[k]), p(s * w, Y[j + 1], Z[k]), p(s * w, Y[j + 1], Z[k + 1])]; F.append(q if s < 0 else q[::-1])
    nb = len(idx); V = np.array([k for k in idx]); so = np.zeros(nb); R = []; m = 15; W = np.linspace(-w - .008, w + .008, nx + 1); lig = [[p(X[i], 0, -e) for i in range(nx + 1)]]   # le rabat part du dos, passe par-dessus et retombe
    long = [(-e + .012, .012), (-.015, .018), (.015, .018), (e - .005, .014), (e + .016, .0)] + [(e + .020 + .001 * a, -.0145 * a) for a in range(1, 11)]
    for a, (z, y) in enumerate(long): b = len(V) + len(R); R += [(W[i] * (1 - .10 * max(0, a - 12) / 2 * (abs(W[i]) / w) ** 6), y, z) for i in range(nx + 1)]; lig.append(list(range(b, b + nx + 1)))
    V = np.concatenate([V, np.array(R)]); so = np.concatenate([so, np.full(len(R), .5)])
    for a in range(len(lig) - 1): F += [[lig[a][i], lig[a + 1][i], lig[a + 1][i + 1], lig[a][i + 1]] for i in range(nx)]
    # ce qu'il y a dedans : du linge roulé, une boîte, qui gonflent le bas
    def ov(c, r, nu=16, nv=10): v = [np.array(c) + np.array(r) * np.array([math.sin(b) * math.cos(a), math.cos(b), math.sin(b) * math.sin(a)]) for b in np.linspace(.02, math.pi - .02, nv) for a in np.arange(nu) * 2 * math.pi / nu]; return v, [[b * nu + a, b * nu + (a + 1) % nu, (b + 1) * nu + (a + 1) % nu, (b + 1) * nu + a] for b in range(nv - 1) for a in range(nu)]
    z0 = .062; dedans = [ov((-.055, -.185, z0), (.085, .078, .048)), ov((.075, -.200, z0 + .004), (.066, .062, .052)), ov((.0, -.13, z0 - .004), (.10, .05, .030))]
    V[:, 2] += z0; r = np.random.default_rng(5); V0 = V.copy(); V = V + r.normal(0, .001, V.shape); pin = np.zeros(len(V)); att = {s: [i for i in range(nb) if abs(V0[i, 0] - s * w) < .001 and V0[i, 1] > -.022] for s in (-1, 1)}
    for s in att:
        pin[att[s]] = 1
    P = tombe(V, F, pin, 70, corps=dedans, repos=V0, masse=.45, plie=o('plieM', 1.6), tend=16, cis=6, epais=.005); P = lisse(P, F, 1); A = np.zeros((len(P), 3)); A[:, 0], n = creux(P, F, loin=.16); A[:, 1] = .3; A[:, 2] = so; L = []; B, G, C = ourlet(P, F, A, .003); pose(L, B, G, C)
    # la bretelle : un ruban plat, d'un coin au clou et du clou à l'autre coin ; deux pattes à bouton sur le rabat
    H = .235; T = np.linspace(0, 1, 25); c = lambda t: np.array([math.copysign(1, t - .5) * w * .98 * abs(2 * t - 1) ** .92, H - (H - .004) * abs(2 * t - 1) ** 1.12, z0 - .035 * (1 - abs(2 * t - 1)) + .004 * math.sin(t * 9)]); Vb, Fb, Ab = [], [], []
    for a, t in enumerate(T):
        q = c(t); d = c(min(1, t + .02)) - c(max(0, t - .02)); d /= np.linalg.norm(d); l = np.cross(d, [0, 0, 1.]); l /= np.linalg.norm(l); tw = .9 * math.exp(-((t - .5) / .10) ** 2); l = l * math.cos(tw) + np.array([0, 0, 1.]) * math.sin(tw); nn = np.cross(l, d); u = .0165 * (1 - .35 * math.exp(-((t - .5) / .06) ** 2))
        for s, h_ in ((-1, 0), (1, 0), (1, 1), (-1, 1)): Vb.append(q + l * u * s + nn * .0022 * h_); Ab.append([.85 if h_ else .5, .55, .5])
        if a: Fb += [[(a - 1) * 4 + k, (a - 1) * 4 + (k + 1) % 4, a * 4 + (k + 1) % 4, a * 4 + k] for k in range(4)]
    pose(L, np.array(Vb), Fb, np.array(Ab)); T_ = BVHTree.FromPolygons([Vector(v) for v in P], [list(f) for f in F])
    for s in (-1, 1):
        l = []; 
        for y in np.linspace(-.095, -.185, 8):
            for x in (-.011, .011):
                h_ = T_.ray_cast(Vector((s * .085 + x, y, .4)), Vector((0, 0, -1))); l.append([s * .085 + x, y, (h_[0].z if h_[0] else .1) + .0035])
        l = np.array(l); l[:, 2] = np.repeat(np.maximum.accumulate(l[:, 2].reshape(-1, 2).max(1)[::1]) * .0 + l[:, 2].reshape(-1, 2).max(1), 2); B, G, C = ourlet(l, [[2 * a, 2 * a + 2, 2 * a + 3, 2 * a + 1] for a in range(7)], np.tile([.9, .62, .5], (16, 1)), .003); pose(L, B, G, C); c_, f = disque(l[11:13].mean(0) + [0, 0, .001], np.array([0, 0, 1.]), .008, .003, 8); pose(L, c_, f, np.tile([.9, .5, 1.], (len(c_), 1)))
    return 'musette', np.concatenate([x[0] for x in L]), [f for x in L for f in x[1]], np.concatenate([x[2] for x in L])
QUOI = [k for k in ('manteau', 'vareuse', 'musette') if o(k, 1)]; M = []
if 'manteau' in QUOI: M.append(manteau('manteau', 1, L=1.02, demi=.29, evase=.22, manche=.56, larg=.20, pente=.42, col=.085))
if 'vareuse' in QUOI: M.append(manteau('vareuse', 2, L=.74, demi=.275, evase=.06, manche=.54, larg=.185, pente=.42, col=.070))
if 'musette' in QUOI: M.append(musette())
S = scene()
for nom, V, F, A in M:
    ob = maille(S, nom, V, F); me = ob.data
    for p in me.polygons: p.use_smooth = True
    c = me.color_attributes.new('aux', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[np.clip(A, 0, 1), np.ones(len(V))].astype('f4').ravel()); me.color_attributes.active_color = c; print(nom, len(V), 'points', sum(len(f) - 2 for f in F), 'triangles', V.min(0).round(2), V.max(0).round(2))
np.savez(OUT.replace('.glb', '.npz'), **{f'{n}_{k}': (np.array(x) if k != 'F' else np.array([f if len(f) == 4 else (f + f[-1:] if len(f) == 3 else f[:4]) for f in x])) for n, V, F, A in M for k, x in (('V', V), ('F', F), ('A', A))})
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=False, export_materials='NONE', export_texcoords=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False)
