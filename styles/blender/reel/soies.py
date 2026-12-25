# soies.py <sortie.npz> <graine> [cle=valeur…] : la soie d'un parachute affalée sur la neige. Une coupole cousue à plat (vingt-deux fuseaux), gonflée, couchée par le vent, qui se vide et retombe toute seule.
# soies.py glb <sortie.glb> <a.npz> <b.npz> <c.npz> : réunit les trois coupoles calculées, chacune tournée et réduite pour sa place dans la clairière (PLACE) : les suspentes du côté de celui qui roule la soie, la toile loin des feux.
# Les trois du jeu (une minute et demie chacune) :
#   soies.py b1.npz 1 pas=.05 N=160 lisse=2 elan=12 masse=.25 plie=.05 vent=6 lat=.35
#   soies.py b2.npz 2 pas=.05 N=160 lisse=2 elan=48 masse=.25 plie=.05 vent=9 lat=.2
#   soies.py b3.npz 3 pas=.05 N=160 lisse=2 elan=30 masse=.35 plie=.03 vent=14 lat=.7 bosse=.18
#   soies.py glb brut.glb b1.npz b2.npz b3.npz ; node soies.mjs brut.glb ../../assets/reel/soies.glb
# Repère de three.js : y vers le haut, la neige en y = 0, le vent vers +x. Points : x creux, y ton, z sorte (0 soie, 1 suspente). uv : le numéro du fuseau (0 à 22), et du sommet (0) à l'ourlet (1).
import sys, math, time, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
NF, R, VENT = 22, 2.6, .13   # fuseaux, rayon de la toile à plat, trou du sommet
PLACE = [(90, .95, 0, 0), (0, .85, 0, .15), (180, .92, 0, -.55)]   # tour en degrés, échelle, décalage en x et en z
def scene(): bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.fps = 24; S.gravity = (0, -9.81, 0); return S
def maille(S, n, V, F): me = bpy.data.meshes.new(n); me.from_pydata([tuple(map(float, v)) for v in V], [], [list(map(int, f)) for f in F]); ob = bpy.data.objects.new(n, me); S.collection.objects.link(ob); return ob
def lu(ob): e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); return P.reshape(-1, 3).astype(float)
def patron(pas):
    """La toile à plat : des cercles de points, le plus grand sur l'ourlet."""
    from scipy.spatial import Delaunay
    P = []; n = int(round((R - VENT) / (pas * .87))); rg = np.linspace(R, VENT, n + 1)
    for k, r in enumerate(rg): m = max(12, int(round(2 * math.pi * r / pas / NF)) * NF if r > .9 else int(round(2 * math.pi * r / pas))); a = (np.arange(m) + .5 * (k % 2)) * 2 * math.pi / m; P.append(np.c_[r * np.cos(a), r * np.sin(a)])
    b = len(P[0]); P = np.concatenate(P); T = Delaunay(P).simplices; c = P[T].mean(1); T = T[np.hypot(*c.T) > VENT * .96]; a, q, s = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; w = (q[:, 0] - a[:, 0]) * (s[:, 1] - a[:, 1]) - (q[:, 1] - a[:, 1]) * (s[:, 0] - a[:, 0]); T = T[np.abs(w) > 1e-6]; w = w[np.abs(w) > 1e-6]; T[w > 0] = T[w > 0][:, ::-1]; return P, T, b
def gonfle(P, elan, tour, g, bosse=.12):
    """La coupole au moment où elle se couche : le sommet pointe vers +x, un peu relevé (elan, en degrés)."""
    r, t = np.hypot(*P.T), np.arctan2(P[:, 1], P[:, 0]); Rc = R / (math.pi / 2); f = r / Rc; k = np.where(f > 1e-3, f / np.maximum(np.sin(f), 1e-3), 1.); A = 2 * np.sqrt(np.maximum(k - 1, 0)) * Rc * np.sin(f) / NF; L = A * np.cos(NF * t) + .05 * f * np.sin(3 * t + g) + .04 * f * np.sin(5 * t - g * 2)
    n = np.c_[np.sin(f) * np.cos(t), np.cos(f), np.sin(f) * np.sin(t)]; V = n * (Rc + L)[:, None]; e, u = math.radians(90 - elan), math.radians(tour); V = V @ np.array([[math.cos(u), 0, -math.sin(u)], [0, 1, 0], [math.sin(u), 0, math.cos(u)]]).T; c, s = math.cos(e), math.sin(e); V = np.c_[V[:, 0] * c + V[:, 1] * s, -V[:, 0] * s + V[:, 1] * c, V[:, 2]]; r = np.random.default_rng(90 + g)
    for k in range(6): d = r.normal(size=3); V = V + bosse / (1 + k % 3) * np.sin(V @ d * (.8 + .5 * (k % 3)) + r.uniform(0, 6))[:, None] * r.normal(size=3) * [1, .6, 1]   # jamais tout à fait ronde
    V[:, 1] -= V[:, 1].min() - .02; return V
def tombe(V, F, repos, N, g, o):
    S = scene(); d = maille(S, 'soie', V, F); r = np.random.default_rng(g); m = 81; X = np.linspace(-5, 5, m); h = lambda x, z: .012 * np.sin(x * 2.1 + g) * np.sin(z * 1.7 + g * 2) + .008 * np.sin(x * 5.3 + z * 3.1 + g); sol = maille(S, 'neige', [(x, h(x, z), z) for x in X for z in X], [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(m - 1) for j in range(m - 1)])
    sol.modifiers.new('c', 'COLLISION'); sol.collision.thickness_outer = .006; sol.collision.cloth_friction = o('frot', 18); sol.collision.use_culling = False
    w = bpy.data.objects.new('vent', None); S.collection.objects.link(w); w.location = (-6, 1.2, 0); w.rotation_euler = Vector((1, -.12, o('lat', .3) * (-1) ** g)).to_track_quat('Z', 'Y').to_euler(); bpy.context.view_layer.objects.active = w; w.select_set(True); bpy.ops.object.forcefield_toggle(); w.field.type = 'WIND'; w.field.noise = 1.5; w.field.seed = 7 + g; w.field.flow = 0
    for f, s in ((1, o('vent', 5)), (int(N * .30), o('vent', 5) * .8), (int(N * .55), 0)): w.field.strength = s; w.field.keyframe_insert('strength', frame=f)
    c = d.modifiers.new('soie', 'CLOTH'); s = c.settings; s.quality = int(o('q', 6)); s.mass = o('masse', .12); s.air_damping = o('air', 2.2); s.tension_stiffness = s.compression_stiffness = o('tend', 12); s.shear_stiffness = o('cis', 3); s.bending_stiffness = o('plie', .12); s.tension_damping = s.compression_damping = 5; s.shear_damping = 3; s.bending_damping = .3
    d.shape_key_add(name='Basis'); k = d.shape_key_add(name='repos'); k.data.foreach_set('co', repos.astype('f4').ravel()); k.value = 0; s.rest_shape_key = k
    q = c.collision_settings; q.distance_min = .006; q.collision_quality = 3; q.use_self_collision = True; q.self_distance_min = o('epais', .010); q.self_friction = 4; c.point_cache.frame_start = 1; c.point_cache.frame_end = N; S.frame_end = N; t = time.time(); A = None
    for f in range(1, N + 1):
        S.frame_set(f)
        if f % 12 == 0 or f in (N - 6, N): P = lu(d); print('  image', f, round(time.time() - t, 1), 's', P.min(0).round(2), P.max(0).round(2), 'bouge', None if A is None else round(float(np.linalg.norm(P - A, axis=1).max()), 3), flush=True); A = P
    return A
def lisse(V, F, k=1):
    E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); n = np.bincount(E.ravel(), minlength=len(V))[:, None]
    for _ in range(k):
        for w in (.5, -.52): s = np.zeros_like(V); np.add.at(s, E[:, 0], V[E[:, 1]]); np.add.at(s, E[:, 1], V[E[:, 0]]); V = V + w * (s / np.maximum(n, 1) - V)
    return V
def normales(V, F): n = np.zeros_like(V); q = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); [np.add.at(n, F[:, k], q) for k in range(3)]; return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def creux(V, F, rayons=64, loin=.45):
    """L'ombre des plis : la part du ciel que voit chaque point, du côté où il regarde le ciel."""
    n = normales(V, F); n = np.where(n[:, 1:2] < 0, -n, n); T = BVHTree.FromPolygons([Vector(v) for v in V], [list(map(int, f)) for f in F]); r = np.random.default_rng(3); D = r.normal(size=(rayons, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); D[:, 1] = np.abs(D[:, 1]); A = np.zeros(len(V))
    for i, (p, m) in enumerate(zip(V, n)):
        s = w = 0
        for d in D:
            c = max(0., float(d @ m)) * .7 + .3 * d[1]; w += c; h = T.ray_cast(Vector(p + m * .006 + d * .003), Vector(d), loin); s += c * (1. if h[0] is None else h[3] / loin * .7)
        A[i] = s / w
    return A
def adouci(A, F):   # là où un pli en couvre un autre, l'ombre passe du clair au noir d'un point au suivant et se voit en dents de scie : on l'étale
    E = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); n = np.bincount(E.ravel(), minlength=len(A)); A = .34 + .66 * np.clip(A, 0, 1)
    for _ in range(5): s = np.zeros_like(A); np.add.at(s, E[:, 0], A[E[:, 1]]); np.add.at(s, E[:, 1], A[E[:, 0]]); A = A + .5 * (s / np.maximum(n, 1) - A)
    return A
def suspentes(V, F, P, b, g):
    """Les suspentes, coupées près du container, qui traînent sur la neige du bord de la toile vers l'endroit d'où venait le vent. Celles que la toile a recouvertes ne se voient pas."""
    r = np.random.default_rng(50 + g); T = BVHTree.FromPolygons([Vector(v) for v in V], [list(map(int, f)) for f in F]); O = V[:b]; C = np.array([V[:, 0].min() - .62, 0, V[:, 2].mean() + r.uniform(-.3, .3)]); L = []; haut = lambda x, z: (lambda h: h[0].y if h[0] else 0.)(T.ray_cast(Vector((x, 3, z)), Vector((0, -1, 0)))); u = np.linspace(0, 1, 49)
    for i in range(NF):
        p = O[int(round((i + .5) * b / NF)) % b]
        if p[0] > V[:, 0].min() + 1.1 or haut(p[0], p[2]) > p[1] + .05: continue
        e = C + np.array([r.normal(0, .15), 0, r.normal(0, .18)]); d = e - p; n = np.array([-d[2], 0, d[0]]); n /= np.linalg.norm(n) + 1e-9; q = p + d * u[:, None]; am = (.09 + .12 * r.random()) * min(1., np.linalg.norm(d)); w = sum(am / k * np.sin(u * math.pi * k * r.uniform(.8, 1.3) + r.uniform(0, 6)) for k in (1, 2, 4)); q += n * (w * np.sin(u * math.pi) ** .6)[:, None]
        y = np.array([max(0., haut(a, c)) for a, _, c in q]); y = np.max([np.r_[y[k:], np.full(k, y[-1])] if k >= 0 else np.r_[np.full(-k, y[0]), y[:k]] for k in range(-2, 3)], 0); y = np.convolve(np.r_[[y[0]] * 2, y, [y[-1]] * 2], [.1, .2, .4, .2, .1], 'valid') + .005 + .004 * (len(L) % 3); q[:, 1] = y; q[0] = p; L.append(q[::2])
    return np.array(L)
def tube(q, r, c=5):
    d = np.gradient(q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; s = np.cross(d, [0, 1., 0]); s /= np.linalg.norm(s, axis=1, keepdims=True) + 1e-9; h = np.cross(s, d); V = np.concatenate([[p + r * (math.cos(a) * x + math.sin(a) * y) for a in np.arange(c) * 2 * math.pi / c] for p, x, y in zip(q, s, h)]); F = []
    for i in range(len(q) - 1):
        for k in range(c): a, b = i * c + k, i * c + (k + 1) % c; F += [(a, a + c, b), (b, a + c, b + c)]
    return V, np.array(F)
if sys.argv[1] != 'glb':
    OUT, G = sys.argv[1], int(sys.argv[2]); O = {k: float(v) for k, v in (a.split('=') for a in sys.argv[3:])}; o = lambda k, d: O.get(k, d); P, F, b = patron(o('pas', .058)); V0 = gonfle(P, o('elan', 24), o('tour', G * 37), G, o('bosse', .12)); print('points', len(P), 'triangles', len(F), 'ourlet', b, V0.min(0).round(2), V0.max(0).round(2), flush=True)
    V = tombe(V0, F, np.c_[P[:, 0], np.zeros(len(P)), P[:, 1]], int(o('N', 120)), G, o); V = lisse(V, F, int(o('lisse', 1))); c = (V.min(0) + V.max(0)) / 2; V[:, 0] -= c[0]; V[:, 2] -= c[2]; V[:, 1] = np.maximum(V[:, 1], .004); np.savez(OUT, V=V, F=F, P=P, b=b, A=creux(V, F), S=suspentes(V, F, P, b, G)); print('étendue', V.min(0).round(2), V.max(0).round(2), flush=True)
else:
    S = scene()
    for i, f in enumerate(sys.argv[3:]):
        D = np.load(f); t, k, dx, dz = PLACE[i]; t = math.radians(t); pose = lambda Q: np.stack([(Q[..., 0] * math.cos(t) + Q[..., 2] * math.sin(t)) * k + dx, Q[..., 1] * k, (-Q[..., 0] * math.sin(t) + Q[..., 2] * math.cos(t)) * k + dz], -1); V, F, P, A = pose(D['V']), D['F'], D['P'], adouci(D['A'], D['F']); r = np.hypot(*P.T) / R; u = (np.arctan2(P[:, 1], P[:, 0]) / (2 * math.pi) % 1) * NF; ob = maille(S, f'soie{i}', V, F); me = ob.data; [setattr(p, 'use_smooth', True) for p in me.polygons]; uv = me.uv_layers.new(name='uv'); cu = u[F]; cu = np.where((cu.max(1) - cu.min(1) > NF / 2)[:, None] & (cu < NF / 2), cu + NF, cu); uv.data.foreach_set('uv', np.c_[cu.ravel(), r[F].ravel()].astype('f4').ravel())
        c = me.color_attributes.new('aux', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[np.clip(A, 0, 1), np.full(len(V), .5), np.zeros(len(V)), np.ones(len(V))].astype('f4').ravel()); me.color_attributes.active_color = c
        T = [tube(q, .0042) for q in pose(D['S'])]; k = 0; Vt, Ft = [], []
        for v, t in T: Vt.append(v); Ft.append(t + k); k += len(v)
        ob = maille(S, f'suspentes{i}', np.concatenate(Vt), np.concatenate(Ft)); [setattr(p, 'use_smooth', True) for p in ob.data.polygons]; print(i, len(V), 'points', len(F), 'triangles', k, 'points de suspentes', V.min(0).round(2), V.max(0).round(2))
    bpy.ops.export_scene.gltf(filepath=sys.argv[2], export_format='GLB', export_yup=False, export_materials='NONE', export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False)
