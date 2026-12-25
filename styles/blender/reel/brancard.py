# brancard.py <couche.npz> <sortie.glb> [cle=valeur…] : le brancard de fortune de Léon. La toile, cousue autour des deux perches, plie sous son poids ; la couverture tombe sur ses jambes.
# Repère de three.js, celui de blesse() dans reel/armee.js : x vers la tête, y vers le haut, les perches en z = ± .27. couche.npz : le corps couché tel que le jeu le pose (V, F, K : 0 veste, 1 peau, 2 pantalon, 3 souliers).
# Couleurs de points : x creux, y place le long de la couverture, z place en travers.
import sys, math, time, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
SRC, OUT = sys.argv[1:3]; O = {k: float(v) for k, v in (a.split('=') for a in sys.argv[3:])}; o = lambda k, d: O.get(k, d)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
PERCHE, RP, YP, BAISSE = .27, .021, .020, .030   # les perches : écart, rayon, hauteur ; de combien il s'enfonce dans la toile
def scene(): bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.fps = 24; S.gravity = (0, -9.81, 0); return S
def maille(S, n, V, F): me = bpy.data.meshes.new(n); me.from_pydata([tuple(map(float, v)) for v in V], [], [list(map(int, f)) for f in F]); ob = bpy.data.objects.new(n, me); S.collection.objects.link(ob); return ob
def lu(ob): e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); return P.reshape(-1, 3).astype(float)
def tissu(V, F, corps, N, pin=None, descend=None, **k):
    """Le tissu V, F tombe sur les corps (V, F) ; pin : ce qui est cousu ; descend : (combien, en combien d'images) pour les corps qui s'enfoncent."""
    S = scene(); d = maille(S, 'tissu', V, F)
    for i, c in enumerate(corps):
        b = maille(S, f'corps{i}', *c); b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .004; b.collision.cloth_friction = 14; b.collision.use_culling = False
        if descend and i == 0: b.location.y = descend[0]; b.keyframe_insert('location', index=1, frame=1); b.location.y = 0; b.keyframe_insert('location', index=1, frame=descend[1])
    m = d.modifiers.new('tissu', 'CLOTH'); s = m.settings; s.quality = int(k.get('q', 7)); s.mass = k.get('masse', .4); s.tension_stiffness = s.compression_stiffness = k.get('tend', 16); s.shear_stiffness = k.get('cis', 5); s.bending_stiffness = k.get('plie', 1.); s.tension_damping = s.compression_damping = 8; s.shear_damping = 5; s.bending_damping = .6; s.air_damping = 1.5
    if pin is not None: g = d.vertex_groups.new(name='pin'); [g.add([int(i)], 1., 'ADD') for i in pin]; s.vertex_group_mass = 'pin'; s.pin_stiffness = 8
    c = m.collision_settings; c.distance_min = .004; c.collision_quality = 3; c.use_self_collision = pin is None; c.self_distance_min = .006; c.self_friction = 6; m.point_cache.frame_start = 1; m.point_cache.frame_end = N; S.frame_end = N; t = time.time(); A = None
    for f in range(1, N + 1):
        S.frame_set(f)
        if f in (N // 3, N * 2 // 3, N - 6, N): P = lu(d); print('  image', f, round(time.time() - t, 1), 's', P.min(0).round(2), P.max(0).round(2), 'bouge', None if A is None else round(float(np.linalg.norm(P - A, axis=1).max()), 4), flush=True); A = P
    return A
def nappe(X, Z, y): nx, nz = len(X), len(Z); V = np.array([(x, y, z) for x in X for z in Z]); F = [[i * nz + j, i * nz + j + 1, (i + 1) * nz + j + 1, (i + 1) * nz + j] for i in range(nx - 1) for j in range(nz - 1)]; return V, F
def tuyau(z, y, r, x0, x1, n=14, m=30):
    V = [(x, y + r * math.cos(a), z + r * math.sin(a)) for x in np.linspace(x0, x1, m) for a in np.arange(n) * 2 * math.pi / n]; return np.array(V), [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(m - 1) for j in range(n)]
def normales(V, F):
    n = np.zeros_like(V)
    for f in F: q = np.cross(V[f[1]] - V[f[0]], V[f[-1]] - V[f[0]]); n[f] += q
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def creux(V, F, autres=(), rayons=40, loin=.22):
    """La part du ciel que voit chaque point : l'ombre des plis, celle du corps sur la toile."""
    n = normales(V, F); T = [BVHTree.FromPolygons([Vector(v) for v in a], [list(map(int, f)) for f in b]) for a, b in ((V, F), *autres)]; r = np.random.default_rng(3); D = r.normal(size=(rayons, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); A = np.zeros(len(V))
    for i, (p, m) in enumerate(zip(V, n)):
        m = m if m[1] > -.3 else -m; s = w = 0
        for d in D:
            d = d if d @ m > 0 else -d; c = d @ m; w += c; q = 1.
            for t in T:
                h = t.ray_cast(Vector(p + m * .004 + d * .002), Vector(d), loin)
                if h[0] is not None: q = min(q, h[3] / loin * .8)
            s += c * q
        A[i] = s / w
    return A
def lisse(V, F, k=1):
    E = np.unique(np.sort(np.array([(a, b) for f in F for a, b in zip(f, f[1:] + f[:1])]), 1), axis=0); n = np.bincount(E.ravel(), minlength=len(V))[:, None]
    for _ in range(k):
        for w in (.5, -.52): s = np.zeros_like(V); np.add.at(s, E[:, 0], V[E[:, 1]]); np.add.at(s, E[:, 1], V[E[:, 0]]); V = V + w * (s / np.maximum(n, 1) - V)
    return V
def ourlet(V, F, A, ep):   # l'épaisseur du tissu sur les bords libres
    n = {(a, b): 1 for f in F for a, b in zip(f, f[1:] + f[:1])}; B = [(a, b) for a, b in n if (b, a) not in n]; nn = normales(V, F); V, A, F, m = list(V), list(A), list(F), {}
    for i in sorted({i for e in B for i in e}): m[i] = len(V); V.append(np.asarray(V[i]) - nn[i] * ep); A.append(A[i] * np.array([.7, 1, 1]))
    for a, b in B: F.append([b, a, m[a], m[b]])
    return np.array(V), F, np.array(A)

c = np.load(SRC); V, F, K = c['V'].astype(float), c['F'].astype(int), c['K']; V[:, 1] -= BAISSE
# ses jambes ne se voient plus sous la couverture : on les couche pour de bon, les talons sur la toile, les pieds moins écartés et tournés vers l'extérieur, le genou blessé un peu relevé
j = K >= 2; x, y, z = V.T; t = ss(.12, -.62, x) * j; cote = np.sign(z); a = np.abs(z); a2 = a - t * .092 + t * .30 * np.maximum(0, y - .17) * ss(-.62, -.74, x); V[:, 2] = np.where(j, cote * a2, z); V[:, 1] = np.where(j, y - t * .070 + .085 * np.exp(-((x + .40) / .20) ** 2) * (z < 0) + .018 * np.exp(-((x + .36) / .16) ** 2) * (z > 0), y)
p = np.maximum(0, V[:, 1] - .09) * ss(-.60, -.70, V[:, 0]) * j; V[:, 0] -= p * np.where(z < 0, .62, .48); V[:, 1] -= p * np.where(z < 0, .24, .16)   # les pointes se laissent aller vers l'avant
corps = (V, F); poser = [tuyau(s * PERCHE, YP, RP, -1.36, 1.36) for s in (-1, 1)]
print('corps', len(V), V.min(0).round(3), V.max(0).round(3))
# ---------- la toile : un drap cousu sur les perches, que le corps creuse
L0, L1 = -1.00, 1.02; pas = o('pasT', .021); X = np.linspace(L0, L1, int(round((L1 - L0) / pas)) + 1); Z = np.linspace(-(PERCHE - .004), PERCHE - .004, int(round(2 * PERCHE / pas)) + 1); T, G = nappe(X, Z, YP + RP + .003); nz = len(Z); r = np.random.default_rng(2)
bord = [i for i in range(len(T)) if i % nz in (0, nz - 1)]; T0 = T.copy(); T[:, 1] += .004 * r.normal(size=len(T)) * (np.abs(T[:, 2]) < PERCHE - .02); T[:, 0] += .010 * np.sin(T[:, 2] * 9) * ss(.75, 1.02, np.abs(T[:, 0]))
P = tissu(T, G, [corps], int(o('NT', 46)), pin=bord, descend=(.075, 26), masse=.32, tend=22, cis=8, plie=.25)
P = lisse(P, G, 1); P[:, 1] += .0012 * np.sin(P[:, 0] * 61 + 3 * np.sin(P[:, 2] * 14)) * ss(PERCHE, PERCHE - .09, np.abs(P[:, 2]))
# le fourreau : la toile fait le tour de la perche, un ourlet dessous, froncé là où la couture tire
Vt = [tuple(p) for p in P]; Ft = [list(f) for f in G]; n = 11
for s, col in ((-1, 0), (1, nz - 1)):
    avant = [i * nz + col for i in range(len(X))]
    for k in range(1, n):
        a = math.radians(8 + 272 * k / (n - 1)); l = []
        for i, xx in enumerate(P[avant0 := [q * nz + col for q in range(len(X))], 0]): e = RP + .0030 + .0016 * math.sin(xx * 47 + k * .8) * math.sin(xx * 13 + 1) + (.0035 if k >= n - 2 else 0); l.append(len(Vt)); Vt.append((float(xx), YP + e * math.cos(a), s * (PERCHE + e * math.sin(a))))
        for i in range(len(X) - 1): q = [avant[i], l[i], l[i + 1], avant[i + 1]]; Ft.append(q if s > 0 else q[::-1])
        avant = l
Vt = np.array(Vt); At = np.zeros((len(Vt), 3)); At[:, 0] = creux(Vt, Ft, [corps]); At[:, 1] = (Vt[:, 0] - L0) / (L1 - L0); At[:, 2] = Vt[:, 2] / PERCHE * .5 + .5; toile = ourlet(Vt, Ft, At, .0022); print('toile', len(toile[0]), 'le creux', P[:, 1].min().round(3))
# ---------- la couverture : jetée sur les jambes, du ventre aux pieds ; elle passe les perches et pend un peu
H0, H1, DEMI = o('haut', .25), o('bas', -1.06), o('demi', .53); pas = o('pasC', .0185); X = np.linspace(H0, H1, int(round((H0 - H1) / pas)) + 1); Z = np.linspace(-DEMI, DEMI, int(round(2 * DEMI / pas)) + 1); C, G = nappe(X, Z, .43); nz = len(Z); G = [f[::-1] for f in G]
C[:, 0] += .022 * C[:, 2] / DEMI + .006 * np.sin(C[:, 2] * 11); C[:, 1] += .010 * np.sin(C[:, 0] * 7 + 1) * np.sin(C[:, 2] * 9) + r.normal(0, .0012, len(C)); C[:, 2] += .018 * np.sin(C[:, 0] * 4)
sol = nappe(np.linspace(-1.1, 1.1, 40), np.linspace(-PERCHE, PERCHE, 12), .034); garde = (K != 1) | (V[:, 0] < .14); ok = garde[F].all(1)
Q = tissu(C, G, [(V, F[ok]), sol, *poser], int(o('NC', 100)), masse=.62, tend=14, cis=4, plie=o('plie', .9)); Q = lisse(Q, G, 1); u = np.repeat(np.linspace(0, 1, len(X)), nz); w = np.tile(np.linspace(0, 1, nz), len(X)); nq = normales(Q, G)
Vc, Fc, uc, wc = [Q], [list(f) for f in G], [u], [w]; m = 5; av = list(range(nz)); b = len(Q)   # le haut, rabattu sur lui-même
for k in range(m + 1): l = list(range(b, b + nz)); e = (.010 if k else .006); src = np.arange(nz) + nz * max(0, k - 0) if k else np.arange(nz); p = Q[src] + nq[src] * e; p[:, 0] += .007 if k == 0 else 0; p[:, 1] += .002 * np.sin(w[:nz] * 40 + k); Vc.append(p); uc.append(np.full(nz, -.01 * (k + 1))); wc.append(w[:nz]); Fc += [[av[i + 1], av[i], l[i], l[i + 1]] for i in range(nz - 1)]; av = l; b += nz
Vc = np.concatenate(Vc); uc = np.concatenate(uc); wc = np.concatenate(wc); Ac = np.zeros((len(Vc), 3)); Ac[:, 0] = creux(Vc, Fc, [(V, F[ok])]); Ac[:, 1] = np.clip(uc * .9 + .1, 0, 1); Ac[:, 2] = wc; couv = ourlet(Vc, Fc, Ac, .005)
S = scene()
for nom, (V_, F_, A_) in (('toile', toile), ('couverture', couv)):
    ob = maille(S, nom, V_, F_); me = ob.data
    for p in me.polygons: p.use_smooth = True
    q = me.color_attributes.new('aux', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', np.c_[np.clip(A_, 0, 1), np.ones(len(V_))].astype('f4').ravel()); me.color_attributes.active_color = q; print(nom, len(V_), 'points', sum(len(f) - 2 for f in F_), 'triangles', V_.min(0).round(3), V_.max(0).round(3))
np.savez(OUT.replace('.glb', '.npz'), corpsV=V, corpsF=F, **{f'{n}_{k}': (np.array(x) if k != 'F' else np.array([f if len(f) == 4 else f + f[-1:] for f in x])) for n, q in (('toile', toile), ('couverture', couv)) for k, x in zip('VFA', q)})
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_yup=False, export_materials='NONE', export_texcoords=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False)
