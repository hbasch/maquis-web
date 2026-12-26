# ballot.py <sortie.npz> [cle=valeur…] : la soie d'un parachute roulée en ballot et ficelée avec ses suspentes. Trop de toile autour d'un noyau : elle se plaque dessus et le surplus se couche en plis, tout seul.
# ballot.py glb <sortie.glb> <a.npz> ; puis node soies.mjs brut.glb ../../assets/reel/ballot.glb
# Repère de three.js : x le long du ballot, y vers le haut, la neige en y = 0. Couleur : le creux. uv : x le fuseau (une couture à chaque nombre entier), y du sommet à l'ourlet, comme la soie étalée (reel/soies.js).
import sys, math, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lits as K   # la simulation, le lissage et le creux sont ceux des couvertures
ARG = sys.argv[1:]; O = {k: float(v) for k, v in (a.split('=') for a in ARG if '=' in a)}; o = lambda k, d: O.get(k, d); K.O = O
lis = K.lis; LIENS = (-.155, .165); D = .37; Y0 = .112   # les deux ficelles, la demi-longueur du noyau, la hauteur de son axe
def rayon(x):   # le noyau : trois bourrelets entre les ficelles, les bouts serrés
    x = np.asarray(x, float); r = .120 + .010 * np.sin(x * 13 + 1)
    for l in LIENS: r = r * (1 - .40 * np.exp(-((x - l) / .030) ** 2))
    return r * (1 - .42 * lis(.20, D, np.abs(x)) ** 1.6)
def bosse(x, a): return 1 + .060 * np.sin(2 * a + 1 + 3 * x) + .045 * np.sin(3 * a - 9 * x) + .030 * np.sin(5 * a + 14 * x + 2)
def pose(x, a, r): y = Y0 + np.cos(a) * r * .92; return np.c_[x, np.where(y < .02, .02 + (y - .02) * .25, y), np.sin(a) * r * 1.10]   # la neige l'aplatit dessous
def profil(n, dr, dx):   # du milieu d'un bout au milieu de l'autre, à la distance dr du noyau : x et r, à pas égaux
    q = np.linspace(-D, D, 400); R = rayon(q) + dr; b = rayon(D) + dr; e = np.linspace(.02, 1, 40)[:-1] * b; X = np.r_[np.full(39, -D - dx), q * (D + dx) / D, np.full(39, D + dx)]; P = np.r_[e, R, e[::-1]]
    s = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(P)))]; t = np.linspace(0, s[-1], n + 1); return np.interp(t, s, X), np.interp(t, s, P), t
def tour(nx, na):   # les facettes d'un tube fermé aux deux bouts par un petit rond
    i, j = np.meshgrid(np.arange(nx), np.arange(na), indexing='ij'); a, b = (i * na + j).ravel(), (i * na + (j + 1) % na).ravel(); return np.c_[a, a + na, b + na, b]
def ballot():
    nx, na = int(o('nx', 74)), int(o('na', 76)); r = np.random.default_rng(int(o('g', 5))); trop, long = o('trop', 1.5), o('long', 1.22)
    x, R, s = profil(nx, .020, .016); a = np.arange(na) * 2 * math.pi / na - math.pi; X, A = np.repeat(x, na), np.tile(a, nx + 1); Rr, S = np.repeat(R, na), np.repeat(s, na); f = np.repeat(lis(.02, .10, R), na)
    v = sum(w * np.sin(n * A + p + X * q) for n, w, p, q in ((7, .35, .4, 6), (11, .45, 2, -9), (16, .30, 4, 11)))   # le surplus, en ondes couchées en long
    e = Rr * (1 + .135 * v * f) + .012 * f * np.sin(X * 38 + 2 * A + 3 * np.sin(A)); V = pose(X, A, e * bosse(X, A)); V[:, 1] = np.maximum(V[:, 1], .012); V += r.normal(0, .0009, V.shape)
    B = np.repeat(rayon(np.clip(x, -D, D)) * np.minimum(1, R / (rayon(np.clip(x, -D, D)) + .020)), na); c = S - S.max() / 2; repos = np.c_[c * long, np.cos(A) * B * trop * 1.05, np.sin(A) * B * trop * 1.05]   # à plat, elle serait bien plus grande
    F = tour(nx, na); K_ = tour(60, 48); qx = np.linspace(-D, D, 61); kx, ka = np.repeat(qx, 48), np.tile(np.arange(48) * 2 * math.pi / 48, 61); N = pose(kx, ka, rayon(kx) * bosse(kx, ka)); m = len(N); N = np.r_[N, N[:48].mean(0)[None], N[-48:].mean(0)[None]]
    P = serre(V, F, repos, N, [list(map(int, q)) for q in K_] + [[m, (j + 1) % 48, j] for j in range(48)] + [[m + 1, m - 48 + j, m - 48 + (j + 1) % 48] for j in range(48)]); return P, F, np.c_[A / (2 * math.pi) * 2.6 + X * 1.3 + .3, .62 + .42 * X + .05 * np.sin(A)], nx, na
def serre(V, F, repos, N, NF_):
    S = K.scene(); d = K.maille(S, 'soie', V, F); g = np.linspace(-1, 1, 3); sol = K.maille(S, 'sol', [(x, .004, z) for x in g for z in g], K.grille(2, 2)); no = K.maille(S, 'noyau', N, NF_)
    for b in (sol, no): b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .003; b.collision.cloth_friction = 12; b.collision.use_culling = False
    m = d.modifiers.new('soie', 'CLOTH'); s = m.settings; s.quality = int(o('q', 7)); s.mass = .12; s.tension_stiffness = s.compression_stiffness = o('tend', 12); s.shear_stiffness = o('cis', 2); s.bending_stiffness = o('plie', .04); s.air_damping = 2; s.use_pressure = True; s.uniform_pressure_force = -o('vide', 14)
    d.shape_key_add(name='Basis'); r = d.shape_key_add(name='repos'); r.data.foreach_set('co', repos.astype('f4').ravel()); r.value = 0; s.rest_shape_key = r
    c = m.collision_settings; c.distance_min = .003; c.collision_quality = 3; c.use_self_collision = True; c.self_distance_min = .004; c.self_friction = 6; n = int(o('N', 36)); m.point_cache.frame_start = 1; m.point_cache.frame_end = n; S.frame_end = n; A = None
    import time; t = time.time()
    for f in range(1, n + 1):
        S.frame_set(f)
        if f % 6 == 0: P = K.lu(d); print('  image', f, round(time.time() - t, 1), 's', P.min(0).round(3), P.max(0).round(3), 'bouge', None if A is None else round(float(np.linalg.norm(P - A, axis=1).max()), 3), flush=True); A = P
    return A
def ficelles(P, F, nx, na):
    """Deux tours serrés à chaque lien, un nœud dessus, deux bouts qui retombent sur la soie."""
    T = BVHTree.FromPolygons([Vector(p) for p in P], [list(map(int, f)) for f in F]); V, Q = [], []; RC = .0030
    def tube(C, ferme=False, k=5):
        C = np.asarray(C); n = len(C); T_ = (np.roll(C, -1, 0) - np.roll(C, 1, 0)) if ferme else np.gradient(C, axis=0); T_ /= np.linalg.norm(T_, axis=1, keepdims=True); u = np.cross(T_, [0.3, .2, .93]); u /= np.linalg.norm(u, axis=1, keepdims=True); w = np.cross(T_, u); b = sum(len(v) for v in V); t = np.arange(k) * 2 * math.pi / k
        V.append((C[:, None] + RC * (np.cos(t)[None, :, None] * u[:, None] + np.sin(t)[None, :, None] * w[:, None])).reshape(-1, 3)); i, j = np.meshgrid(np.arange(n if ferme else n - 1), np.arange(k), indexing='ij'); i, j = i.ravel(), j.ravel(); q = (i + 1) % n; Q.append(b + np.c_[i * k + j, i * k + (j + 1) % k, q * k + (j + 1) % k, q * k + j])
    def dehors(x, a, r=.4):   # le premier point de la soie qu'on rencontre en venant de loin
        c = np.array([x, Y0, 0]); d = np.array([0, math.cos(a), math.sin(a)]); h = T.ray_cast(Vector(c + d * r), Vector(-d), r); return c + d * r if h[0] is None else np.array(h[0])
    from scipy.spatial import ConvexHull
    for n, l in enumerate(LIENS):
        for e in (-.0045, .0035):
            t = np.linspace(0, 2 * math.pi, 48, endpoint=False); C = np.array([dehors(l + e + .003 * math.sin(a + n * 2), a) for a in t]); c2 = C[:, 1:]; h = ConvexHull(c2).vertices; H = c2[h]; m = H.mean(0); g = np.r_[H, H[:1]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=1))]; u = np.linspace(0, s[-1], 35)[:-1]; Y, Z = np.interp(u, s, g[:, 0]), np.interp(u, s, g[:, 1]); q = np.c_[Y, Z] - m; q *= 1 + .8 * RC / np.linalg.norm(q, axis=1, keepdims=True); tube(np.c_[np.full(34, l + e) + .003 * np.sin(np.linspace(0, 6.28, 34) + n * 2), m + q], True)
        a0 = .35 - .5 * n; k = dehors(l, a0) + [0, .006, 0]; t = np.linspace(0, 1, 20); tube(k + np.c_[.011 * np.sin(t * 6.28 * 1.5), .004 + .005 * np.sin(t * 6.28 * 3 + 1), .009 * np.cos(t * 6.28 * 1.5)])
        for sg, lon in ((1, .15), (-1, .11)):
            C = [k]; a = a0
            for i in range(1, 15):
                f = i / 14; x = l + sg * lon * .55 * f + .012 * math.sin(f * 7 + n + sg); a = a0 + sg * (.25 + .9 * f) * .9; p = dehors(x, a); d = np.array([0, math.cos(a), math.sin(a)]); C.append(p + d * RC * 1.2 + d * .010 * math.exp(-f * 9))
            tube(C)
    V = np.concatenate(V); V[:, 1] = np.maximum(V[:, 1], .004); return V, np.concatenate(Q)
if __name__ == '__main__' and ARG[0] != 'glb':
    P, F, U, nx, na = ballot(); P = K.lisse(P, F, 1)
    for l in LIENS:   # la ficelle serre : les plis s'y pincent
        w = np.exp(-((P[:, 0] - l) / .020) ** 2); c = np.array([0, Y0]); q = P[:, 1:] - c; r = np.linalg.norm(q, axis=1); m = np.median(r[np.abs(P[:, 0] - l) < .012]); P[:, 1:] = c + q * (1 + w * (np.minimum(1, (m * .80 + (r - m) * .22) / np.maximum(r, 1e-6)) - 1))[:, None]
    P[:, 1] -= P[:, 1].min(); A = K.creux(P, F, loin=.12); C, Q = ficelles(P, F, nx, na)
    j = np.arange(nx + 1) * na; F = F.copy(); w = F[:, 3] % na == 0; F[w, 2] = len(P) + F[w, 2] // na; F[w, 3] = len(P) + F[w, 3] // na; P, A, U = np.r_[P, P[j]], np.r_[A, A[j]], np.r_[U, U[j] + [2.6, 0]]   # la toile fait un tour : ses dessins se raccordent dessous, contre la neige
    np.savez(ARG[0], V=P, F=F, A=A, U=U, C=C, Q=Q); print('ballot', len(P), 'points,', 2 * len(F), 'triangles ; ficelles', 2 * len(Q), P.min(0).round(3), P.max(0).round(3), 'creux', A.min().round(2), A.mean().round(2))
elif __name__ == '__main__':
    d = np.load(ARG[2]); S = K.scene()
    for nom, V, F, A, U in (('ballot', d['V'], d['F'], d['A'], d['U']), ('ficelle', d['C'], d['Q'], np.full(len(d['C']), .85), np.zeros((len(d['C']), 2)))):
        me = K.maille(S, nom, V, F).data
        for p in me.polygons: p.use_smooth = True
        c = me.color_attributes.new('aux', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[A, A, A, np.ones(len(V))].astype('f4').ravel()); me.color_attributes.active_color = c; i = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', i); me.uv_layers.new(name='uv').data.foreach_set('uv', U[i].astype('f4').ravel())
    bpy.ops.export_scene.gltf(filepath=ARG[1], export_format='GLB', export_yup=False, export_materials='NONE', export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False)
