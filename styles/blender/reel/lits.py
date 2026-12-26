# lits.py <sortie.npz> <quoi> [cle=valeur…] : ce qu'on pose sur les lits de branches de l'abri. Tout est cousu à plat, jeté, et retombe tout seul.
# lits.py glb <sortie.glb> <a.npz>… : réunit les pièces ; puis node soies.mjs brut.glb ../../assets/reel/lits.glb
#   quoi : etalee (la couverture tirée, le haut rabattu), ouverte (rejetée vers les pieds, comme on se lève), coin (un coin rejeté, on s'est glissé dehors), pliee (en carré), sac (l'oreiller : un sac de jute bourré de paille)
# Repère d'un lit, celui de three.js : x en travers, y vers le haut, z du pied (0) vers la tête (1,82, contre les rondins du fond). Les coordonnées d'image vont de 0 à 1 d'un bord à l'autre de la pièce ; la couleur du point dit son creux.
# Le lit est celui de Kephart (« Camping and Woodcraft », 1917) : quatre rondins piqués en rectangle, les rameaux dressés en écailles, la tête d'abord. reel/lits.js a les mêmes cotes.
import sys, math, time, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
if __name__ == '__main__': OUT, QUOI = sys.argv[1:3]; O = {k: float(v) for k, v in (a.split('=') for a in sys.argv[3:] if '=' in a)}
o = lambda k, d: O.get(k, d); lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
LARG, LONG, RB = .435, 1.82, .052   # du milieu à l'axe des rondins, longueur, rayon des rondins
def tas(x, z):   # le dessus des rameaux : bombé au milieu, il s'affaisse contre les rondins
    d = lis(LARG, LARG - .20, np.abs(x)) * lis(0, .22, z) * lis(LONG + .06, LONG - .10, z); return .075 + .125 * d + .012 * np.sin(x * 11 + z * 5) * d + .010 * np.sin(z * 9 - x * 4 + 1) * d
def relief(x, z):
    r = lambda d, h: np.where(np.abs(d) < RB, h + np.sqrt(np.maximum(RB ** 2 - d ** 2, 0)), 0.); dans = (np.abs(x) < LARG) & (z > 0) & (z < LONG); H = np.where(dans, tas(x, z), 0.); long = (z > -.06) & (z < LONG + .06); H = np.maximum(H, np.where(long, np.maximum(r(x - LARG, RB), r(x + LARG, RB)), 0)); return np.maximum(H, np.where(np.abs(x) < LARG, np.maximum(r(z, RB * .95), r(z - LONG, RB * .95)), 0))
def scene(): bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.fps = 24; S.gravity = (0, -9.81, 0); return S
def maille(S, n, V, F): me = bpy.data.meshes.new(n); me.from_pydata([tuple(map(float, v)) for v in V], [], [list(map(int, f)) for f in F]); ob = bpy.data.objects.new(n, me); S.collection.objects.link(ob); return ob
def lu(ob): e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); return P.reshape(-1, 3).astype(float)
def grille(nx, ny): i, j = np.meshgrid(np.arange(nx), np.arange(ny), indexing='ij'); a = (i * (ny + 1) + j).ravel(); return np.c_[a, a + 1, a + ny + 2, a + ny + 1]
def tombe(V, F, repos, N, plat=False, **k):
    S = scene(); d = maille(S, 'drap', V, F); x, z = np.meshgrid(np.arange(-1.3, 1.31, .026), np.arange(-.9, 2.3, .026), indexing='ij'); h = np.zeros_like(x) if plat else relief(x, z); s = maille(S, 'sol', np.c_[x.ravel(), h.ravel(), z.ravel()], grille(x.shape[0] - 1, x.shape[1] - 1)[:, ::-1] * 0 + np.c_[grille(x.shape[0] - 1, x.shape[1] - 1)])
    obs = [s] + ([] if plat else [maille(S, 'mur', [(-2, -1, LONG + .055), (2, -1, LONG + .055), (2, 2, LONG + .055), (-2, 2, LONG + .055)], [(0, 1, 2, 3)])])
    for b in obs: b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .004; b.collision.cloth_friction = k.get('frot', 25); b.collision.use_culling = False
    m = d.modifiers.new('drap', 'CLOTH'); s = m.settings; s.quality = int(k.get('q', 7)); s.mass = k.get('masse', .5); s.tension_stiffness = s.compression_stiffness = k.get('tend', 18); s.shear_stiffness = k.get('cis', 5); s.bending_stiffness = k.get('plie', 1.2); s.tension_damping = s.compression_damping = 8; s.shear_damping = 5; s.bending_damping = .5; s.air_damping = 1.5
    if k.get('gonfle'): s.use_pressure = True; s.uniform_pressure_force = k['gonfle']
    if repos is not None: d.shape_key_add(name='Basis'); r = d.shape_key_add(name='repos'); r.data.foreach_set('co', repos.astype('f4').ravel()); r.value = 0; s.rest_shape_key = r
    c = m.collision_settings; c.distance_min = .004; c.collision_quality = 3; c.use_self_collision = True; c.self_distance_min = k.get('epais', .008); c.self_friction = 8; m.point_cache.frame_start = 1; m.point_cache.frame_end = N; S.frame_end = N; t = time.time(); A = None
    for f in range(1, N + 1):
        S.frame_set(f)
        if f % 15 == 0 or f == N: P = lu(d); print('  image', f, round(time.time() - t, 1), 's', P.min(0).round(2), P.max(0).round(2), 'bouge', None if A is None else round(float(np.linalg.norm(P - A, axis=1).max()), 3), flush=True); A = P
    return A
def lisse(V, F, k=1):
    E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), 1), axis=0); n = np.bincount(E.ravel(), minlength=len(V))[:, None]
    for _ in range(k):
        for w in (.5, -.52): s = np.zeros_like(V); np.add.at(s, E[:, 0], V[E[:, 1]]); np.add.at(s, E[:, 1], V[E[:, 0]]); V = V + w * (s / np.maximum(n, 1) - V)
    return V
def normales(V, F): n = np.zeros_like(V); q = np.cross(V[F[:, 2]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 1]]); [np.add.at(n, F[:, k], q) for k in range(4)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def creux(V, F, rayons=72, loin=.30, lit=True):
    """La part du ciel que voit chaque point, de part et d'autre du tissu : on garde la face la plus claire. Le sol et le lit cachent aussi."""
    n = normales(V, F); T = BVHTree.FromPolygons([Vector(v) for v in V], [list(map(int, f)) for f in F]); r = np.random.default_rng(3); D = r.normal(size=(rayons, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); A = np.zeros((len(V), 2))
    for i, (p, m) in enumerate(zip(V, n)):
        for q, e in enumerate((1, -1)):
            s = w = 0; b = m * e; O_ = Vector(p + b * .005)
            for d in D:
                d = d if d @ b > 0 else -d; c = float(d @ b); w += c
                if d[1] < 0 and p[1] / -d[1] < loin: s += c * max(0., p[1] / -d[1]) / loin * .45; continue
                h = T.ray_cast(O_, Vector(d), loin); s += c * (1. if h[0] is None else h[3] / loin * .7)
            A[i, q] = s / w
    A = A.max(1); E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]), 1), axis=0); nb = np.bincount(E.ravel(), minlength=len(A)); A = .22 + .78 * np.clip(A * 1.15, 0, 1)
    for _ in range(2): s = np.zeros_like(A); np.add.at(s, E[:, 0], A[E[:, 1]]); np.add.at(s, E[:, 1], A[E[:, 0]]); A = A + .5 * (s / np.maximum(nb, 1) - A)
    return A
def bords(V, F, A, U, ep):   # l'épaisseur du drap sur ses bords libres
    c = {}
    for f in F:
        for a, b in zip(f, np.roll(f, -1)): c[(a, b)] = 1
    B = [(a, b) for a, b in c if (b, a) not in c]; I = sorted({i for e in B for i in e}); n = normales(V, F); m = {i: len(V) + k for k, i in enumerate(I)}; return np.r_[V, V[I] - n[I] * ep], np.r_[F, [[b, a, m[a], m[b]] for a, b in B]], np.r_[A, A[I] * .7], np.r_[U, U[I]]
W, L = 1.42, 1.72   # une couverture de troupe
def drap(pas=.024): nx, ny = int(round(W / pas)), int(round(L / pas)); x, s = np.meshgrid(np.linspace(-W / 2, W / 2, nx + 1), np.linspace(0, L, ny + 1), indexing='ij'); return x.ravel(), s.ravel(), grille(nx, ny)
def ride(x, s, g, a, k0):   # des ondes de toutes les tailles, au hasard : un drap jeté n'arrive jamais à plat
    r = np.random.default_rng(g); y = 0
    for k in range(9): f = k0 * (1 + k * .55); t = r.uniform(0, math.pi); y = y + a / (1 + k * .5) * np.sin((x * math.cos(t) + s * math.sin(t)) * f + r.uniform(0, 6.28))
    return y
def couverture(quoi):
    x, s, F = drap(o('pas', .024)); repos = np.c_[x, np.zeros_like(x), s]; r = np.random.default_rng(7)
    if quoi == 'etalee':   # tirée jusqu'à la poitrine, le haut rabattu de trente centimètres
        c = 1.40; e = .020; t = np.clip((s - c) / (math.pi * e), 0, 1) * math.pi; z = np.where(s < c, s, c + e * np.sin(t) - np.maximum(0, s - c - math.pi * e)); y = np.where(s < c, 0, e - e * np.cos(t)); V = np.c_[x * .97 + .02 * np.sin(s * 4), y + .245 + ride(x, s, 3, .010, 7), z * .97 + .04]
    elif quoi == 'ouverte':   # on s'est levé : le haut a été rejeté vers les pieds et de côté
        c = .80; e = .035; t = np.clip((s - c) / (math.pi * e), 0, 1) * math.pi; z = np.where(s < c, s, c + e * np.sin(t) - np.maximum(0, s - c - math.pi * e)); y = np.where(s < c, 0, e - e * np.cos(t)); q = np.maximum(0, s - c); V = np.c_[x * .90 + .30 * q + .05 * np.sin(s * 6 + x * 3), y + .26 + ride(x, s, 11, .022, 9) + .05 * q, z * .92 + .05 + .30 * q * x]
    else:   # un coin rejeté : on s'est glissé dehors sans défaire le reste
        th = math.radians(o('coin', 52)); nx, ns = math.cos(th), math.sin(th); c = .43 * ns + .40 * nx + .60; e = .030; d = x * nx + s * ns - c; t = np.clip(d / (math.pi * e), 0, 1) * math.pi; r_ = np.where(d < 0, d, e * np.sin(t) - np.maximum(0, d - math.pi * e)) - d; X = x + r_ * nx; Z = s + r_ * ns; V = np.c_[X * .97 - .03 * np.sin(s * 3.1), np.where(d < 0, 0, e - e * np.cos(t)) + .25 + ride(x, s, 23, .014, 6), Z * .96 + .06 + .05 * x]
    V += r.normal(0, .0012, V.shape); P = lisse(tombe(V, F, repos, int(o('N', 100)), masse=.5, plie=o('plie', 1.0), tend=20, cis=o('cis', 5), epais=.009, frot=30), F, 1); return P, F, np.c_[(x / W + .5), s / L], .005
def pliee():
    """En six épaisseurs : en deux dans la largeur, puis en trois. Les plis se voient devant et sur un côté."""
    nx, ny = 30, 72; e = .0105; l3 = L / 3; x, s = np.meshgrid(np.linspace(0, 1, 2 * nx + 1), np.linspace(0, 1, ny + 1), indexing='ij'); x, s = x.ravel(), s.ravel(); dem = W / 2; a = x * W; r1 = e / 2; b = np.where(a < dem, a, W - a); X = b - dem / 2; ha = np.where(a < dem, 0., e); q = np.clip((a - dem + .010) / .020, 0, 1); ha = e * lis(0, 1, q); X = X + .006 * np.sin(q * math.pi)
    t = s * 3; k = np.minimum(2, np.floor(t)).astype(int); f = t - k; sens = np.where(k % 2 == 0, 1, -1); Z = np.where(sens > 0, f, 1 - f) * l3; H = 2 * e * k; w = .05   # les demi-tours
    for n, z0, sg in ((1, l3, 1), (2, 0, -1)): d = np.clip((t - n) / w, -1, 1); m = np.abs(t - n) < w; Z = np.where(m, z0 + sg * .012 * np.cos(d * math.pi / 2) - sg * (1 - np.cos(d * math.pi / 2)) * w * l3 * .0, Z); H = np.where(m, 2 * e * (n - .5 + .5 * np.sin(d * math.pi / 2)), H)
    r = np.random.default_rng(9); g = .006 * np.sin(X * 9 + 1) * np.sin(Z * 8 + 2) + .0025 * np.sin(X * 31 + H * 90) + .0025 * np.sin(Z * 27 + H * 140); V = np.c_[X + .010 * np.sin(H * 130 + 1) + .004 * np.sin(Z * 14 + H * 60), H + ha + .006 + g * (H + ha) / (6 * e) * 1.6 - .012 * lis(.75, 1, np.abs(X) / (dem / 2)) * (H + ha) / (6 * e), Z - l3 / 2 + .010 * np.sin(H * 100 + 3) + .004 * np.sin(X * 13 + H * 70)]
    return V, grille(2 * nx, ny), np.c_[x, s], .0045
def sac():
    """Cinquante-huit centimètres sur trente-six, deux morceaux cousus bord à bord, la paille dedans pousse de partout."""
    nx, ny = 40, 26; w, h = .58, .37; i, j = np.meshgrid(np.arange(nx + 1), np.arange(ny + 1), indexing='ij'); X = (i / nx - .5).ravel() * w; Z = (j / ny - .5).ravel() * h; bord = ((i == 0) | (i == nx) | (j == 0) | (j == ny)).ravel(); n = len(X); d = np.where(bord, 0, .012); haut = np.c_[X, .10 + d, Z]; bas = np.c_[X, .10 - d, Z]; idx = np.arange(n); inv = np.where(bord, idx, 0); lib = np.where(~bord)[0]; inv[lib] = n + np.arange(len(lib)); G = grille(nx, ny); F = np.r_[G, inv[G][:, ::-1]]; V = np.r_[haut, bas[lib]]; U = np.r_[np.c_[X / w + .5, Z / h + .5], np.c_[X / w + .5, Z / h + .5][lib]]
    r = np.random.default_rng(4); repos = V + .0; V = V + r.normal(0, .0015, V.shape); P = tombe(V, F, repos, int(o('N', 40)), plat=True, masse=1.2, plie=o('plie', .6), tend=30, cis=12, gonfle=o('gonfle', 120), epais=.004, frot=10); P = P * [1, .92, 1]; bo = .008 * np.sin(P[:, 0] * 23 + 1) * np.sin(P[:, 2] * 27 + 2) + .005 * np.sin(P[:, 0] * 51 + P[:, 2] * 37); P[:, 1] += np.where(P[:, 1] > P[:, 1].mean(), bo, 0); P[:, 1] -= P[:, 1].min(); return P, F, U, 0
if __name__ == '__main__' and OUT == 'glb':
    S = scene()
    for f in sys.argv[3:]:
        d = np.load(f); V, F, A, U = (d[k] for k in 'VFAU'); nom = str(d['nom']); ob = maille(S, nom, V, F); me = ob.data
        for p in me.polygons: p.use_smooth = True
        c = me.color_attributes.new('aux', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[A, A, A, np.ones(len(V))].astype('f4').ravel()); me.color_attributes.active_color = c; i = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', i); me.uv_layers.new(name='uv').data.foreach_set('uv', U[i].astype('f4').ravel())
        print(nom, len(V), 'points', 2 * len(F), 'triangles', V.min(0).round(2), V.max(0).round(2))
    bpy.ops.export_scene.gltf(filepath=QUOI, export_format='GLB', export_yup=False, export_materials='NONE', export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False)
elif __name__ == '__main__':
    V, F, U, ep = pliee() if QUOI == 'pliee' else sac() if QUOI == 'sac' else couverture(QUOI); A = creux(V, F)
    if ep: V, F, A, U = bords(V, F, A, U, ep)
    np.savez(OUT, V=V, F=F, A=A, U=U, nom=QUOI); print(QUOI, len(V), 'points', V.min(0).round(3), V.max(0).round(3), 'creux', A.min().round(2), A.mean().round(2))
