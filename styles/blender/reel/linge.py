# linge.py <sortie.npz> <quoi> [cle=valeur…] : le linge du camp sur sa corde. Chaque pièce est cousue à plat, épinglée, et elle pend toute seule.
# linge.py glb <sortie.glb> <a.npz>… : réunit les pièces ; puis node soies.mjs brut.glb ../../assets/reel/linge.glb
#   quoi : chemise (sans col, pendue par les pans, comme on le faisait pour ne pas marquer les épaules), calecon (long, par la ceinture), torchon et couverture (à cheval sur la corde), chaussettes (une paire de laine)
# Repère : x le long de la corde, y vers le haut, la corde en y = 0, z vers le camp. Le point garde sa place sur la pièce cousue (uv, en mètres), son creux, sa sorte (0 tissu, .5 bord ou patte, 1 bouton) et sa distance à la corde.
import sys, math, time, numpy as np, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT, QUOI = sys.argv[1:3]; O = {k: float(v) for k, v in (a.split('=') for a in sys.argv[3:] if '=' in a)}; o = lambda k, d: O.get(k, d)
lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def scene(): bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.fps = 24; S.gravity = (0, -9.81, 0); return S
def maille(S, n, V, F): me = bpy.data.meshes.new(n); me.from_pydata([tuple(map(float, v)) for v in V], [], [list(map(int, f)) for f in F]); ob = bpy.data.objects.new(n, me); S.collection.objects.link(ob); return ob
def lu(ob): e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); return P.reshape(-1, 3).astype(float)
def tombe(V, F, pin, N, repos=None, corps=(), souffle=(.15, 1.1), **k):
    """Le tissu tenu où pin vaut 1 ; un peu d'air au début le décolle de lui-même, puis il se pose."""
    S = scene(); d = maille(S, 'drap', V, F); g = d.vertex_groups.new(name='pin'); [g.add([int(i)], float(pin[i]), 'ADD') for i in np.where(pin > 0)[0]]
    for c in corps: b = maille(S, 'corps', *c); b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .003; b.collision.cloth_friction = 12; b.collision.use_culling = False
    m = d.modifiers.new('drap', 'CLOTH'); s = m.settings; s.quality = int(k.get('q', 7)); s.mass = k.get('masse', .3); s.vertex_group_mass = 'pin'; s.pin_stiffness = 5; s.tension_stiffness = s.compression_stiffness = k.get('tend', 16); s.shear_stiffness = k.get('cis', 4); s.bending_stiffness = k.get('plie', .5); s.tension_damping = s.compression_damping = 7; s.shear_damping = 5; s.bending_damping = .5; s.air_damping = 1.2
    if repos is not None: d.shape_key_add(name='Basis'); r = d.shape_key_add(name='repos'); r.data.foreach_set('co', repos.astype('f4').ravel()); r.value = 0; s.rest_shape_key = r
    c = m.collision_settings; c.distance_min = .003; c.collision_quality = 3; c.use_self_collision = True; c.self_distance_min = k.get('epais', .005); c.self_friction = 6; m.point_cache.frame_start = 1; m.point_cache.frame_end = N; S.frame_end = N; t = time.time(); A = None
    for f in range(1, N + 1):
        S.gravity = (souffle[0] * 9.81 * math.sin(f * .21) * max(0, 1 - f / (N * .6)), -9.81, souffle[1] * max(0, 1 - f / (N * .5)) * (1 + math.sin(f * .33))); S.frame_set(f)
        if f % 20 == 0 or f == N: P = lu(d); print('  image', f, round(time.time() - t, 1), 's', P.min(0).round(2), P.max(0).round(2), 'bouge', None if A is None else round(float(np.linalg.norm(P - A, axis=1).max()), 3), flush=True); A = P
    return A
def aretes(F): return np.unique(np.sort(np.array([(a, b) for f in F for a, b in zip(f, list(f[1:]) + [f[0]])]), 1), axis=0)
def lisse(V, F, k=1):
    E = aretes(F); n = np.bincount(E.ravel(), minlength=len(V))[:, None]
    for _ in range(k):
        for w in (.5, -.52): s = np.zeros_like(V); np.add.at(s, E[:, 0], V[E[:, 1]]); np.add.at(s, E[:, 1], V[E[:, 0]]); V = V + w * (s / np.maximum(n, 1) - V)
    return V
def normales(V, F):
    n = np.zeros_like(V)
    for f in F: n[list(f)] += np.cross(V[f[1]] - V[f[0]], V[f[-1]] - V[f[0]])
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)
def creux(V, F, rayons=64, loin=.22):
    n = normales(V, F); T = BVHTree.FromPolygons([Vector(v) for v in V], [list(map(int, f)) for f in F]); r = np.random.default_rng(3); D = r.normal(size=(rayons, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); A = np.zeros(len(V))
    for i, (p, m) in enumerate(zip(V, n)):
        s = w = 0; O_ = Vector(p + m * .004)
        for d in D: d = d if d @ m > 0 else -d; c = float(d @ m); w += c; h = T.ray_cast(O_, Vector(d), loin); s += c * (1. if h[0] is None else h[3] / loin * .7)
        A[i] = s / w
    E = aretes(F); nb = np.bincount(E.ravel(), minlength=len(A)); A = .20 + .80 * np.clip(A * 1.12, 0, 1)
    for _ in range(2): s = np.zeros_like(A); np.add.at(s, E[:, 0], A[E[:, 1]]); np.add.at(s, E[:, 1], A[E[:, 0]]); A = A + .5 * (s / np.maximum(nb, 1) - A)
    return A
class Piece:
    """Des nœuds nommés, deux épaisseurs (0 dos, 1 devant) ; un nœud sans épaisseur est cousu."""
    def __init__(s): s.i = {}; s.V = []; s.U = []; s.R = []; s.F = []; s.so = []
    def n(s, cle, p, u, rep=None, so=0.):
        if cle not in s.i: s.i[cle] = len(s.V); s.V.append(p); s.U.append(u); s.R.append(p if rep is None else rep); s.so.append(so)
        return s.i[cle]
    def f(s, *q): q = list(dict.fromkeys(q)); s.F.append(q) if len(q) > 2 else None
def chemise(pas):
    """Pendue par les pans : le bas de la chemise est sur la corde, l'encolure en bas, les manches retombent plus bas encore."""
    P = Piece(); D, L, M, H, C = .29, .78, .50, .165, .085   # demi-largeur, longueur, manche, hauteur de manche, demi-encolure
    im = round(D / pas); ny = round(L / pas); nm = round(M / pas); jm = round(H / pas); ic = round(C / pas); epaule = lambda a: .16 * max(0., a - C)
    dans = lambda i, j: -im <= i < im and 0 <= j < ny or (im <= i < im + nm or -im - nm <= i < -im) and 0 <= j < jm   # j : depuis les épaules
    bord = lambda i, j: not all(dans(a, b) for a, b in ((i, j), (i - 1, j), (i, j - 1), (i - 1, j - 1)))
    ouvert = lambda i, j: j == ny or abs(i) == im + nm or j == 0 and abs(i) < ic
    def noeud(i, j, f):
        x, a = i * pas, abs(i * pas); y = -L + j * pas + epaule(a); fin = 1. - .35 * lis(D, D + M, a); 
        if a > D: y = -L + epaule(a) + j * pas * fin
        pan = .05 * (1 - lis(0, D * .9, a)) * lis(ny - 5, ny, j); y += pan * .6; e = 'c' if bord(i, j) and not ouvert(i, j) else f
        if f and j < 3 and j * pas < .055 * (1 - (a / (C + 1e-6)) ** 2): j_ = 1   # l'encolure descend devant
        z = 0 if e == 'c' else (.030 if a < D else .022) * (1 if f else -1) * (.4 + .6 * min(1, (min(abs(im - abs(i)), 6) / 6 if a < D else 1))); return P.n((i, j, e), (x, y, z), (x, j * pas))
    for f in (0, 1):
        for i in range(-im - nm, im + nm):
            for j in range(ny):
                if not dans(i, j) or f and j * pas < .06 - pas * .5 and abs(i + .5) * pas < C * (1 - j * pas / .07): continue
                q = [noeud(i, j, f), noeud(i + 1, j, f), noeud(i + 1, j + 1, f), noeud(i, j + 1, f)]; P.f(*(q if f else q[::-1]))
    pin = {k: 1 for k in P.i if k[1] == ny and min(abs(k[0] * pas - x) for x in (-.235, .0, .235)) < pas * .75}; return P, pin
def calecon(pas):
    P = Piece(); n = round(.21 / pas); ny = round(.98 / pas); jc = round(.30 / pas)
    def noeud(i, j, f, c):
        t = j * pas; s = 1 if c >= 0 else -1; xo = float(np.interp(t, [0, .06, .22, .34, .60, .98], [.195, .205, .245, .235, .185, .125])); xi = 0. if j <= jc else float(np.interp(t, [.30, .36, .98], [.004, .014, .045])); k = abs(i) / n; x = s * (xi + (xo - xi) * k) if i or j > jc else 0.; cou = abs(i) == n or i == 0 and j >= jc
        e = 'c' if cou and (j or abs(i) == n) else f; z = 0 if e == 'c' else .030 * (1 if f else -1) * (.35 + .65 * math.sin(math.pi * min(1, max(0, k if j > jc else 1 - abs(k - 0) * .9))) ** .5); return P.n((i, j, e, s if i == 0 and j > jc else 0), (x, -t, z), (x, t))
    for f in (0, 1):
        for i in range(-n, n):
            for j in range(ny): c = 1 if i >= 0 else -1; q = [noeud(i, j, f, c), noeud(i, j + 1, f, c), noeud(i + 1, j + 1, f, c), noeud(i + 1, j, f, c)]; P.f(*(q if f else q[::-1]))
    pin = {k: 1 for k in P.i if k[1] == 0 and min(abs(P.V[P.i[k]][0] - x) for x in (-.180, .180, .01)) < pas * .75}; return P, pin
def nappe(pas, larg, avant, arriere):
    """À cheval sur la corde : toute la ligne du haut la suit."""
    P = Piece(); nx = round(larg / pas); na = round(avant / pas); nb = round(arriere / pas)
    for i in range(nx + 1):
        for j in range(-nb, na + 1): x = -larg / 2 + i * larg / nx; s = j * pas; r = .010; a = np.clip(s / r, -math.pi / 2, math.pi / 2); P.n((i, j), (x, r * math.cos(a) - r - max(0, abs(s) - r * math.pi / 2), r * math.sin(a) + (.02 * abs(s) * (1 if s > 0 else -1))), (x, s))
    for i in range(nx):
        for j in range(-nb, na): P.f(P.i[(i, j)], P.i[(i, j + 1)], P.i[(i + 1, j + 1)], P.i[(i + 1, j)])
    return P, {k: 1 for k in P.i if k[1] == 0}
def chaussettes(pas):
    """Chaque chaussette est un tube cousu, la jambe, le talon, le pied ; pendue par le haut."""
    P = Piece()
    for q, (x0, inc) in enumerate(((-.075, .06), (.070, -.05))):
        ax = [(0, 0)]; na = round(.50 / pas); m = round(.092 / pas)
        def axe(t):   # la ligne du milieu : descend 27 cm, tourne au talon, file vers la pointe
            if t < .25: return 0., -t, 0.
            if t < .33: a = (t - .25) / .08 * 1.15; return .070 * (1 - math.cos(a)), -.25 - .070 * math.sin(a), a
            a = 1.15; b = .070 * (1 - math.cos(a)), -.25 - .070 * math.sin(a); return b[0] + (t - .33) * math.sin(a), b[1] - (t - .33) * math.cos(a), a
        for f in (0, 1):
            def nd(i, j, f=f):
                t = j * pas; X, Y, a = axe(t); w = float(np.interp(t, [0, .05, .16, .26, .32, .44, .50], [.045, .043, .050, .047, .050, .043, .018])); k = i / m * 2 - 1; s = 1 if q % 2 else -1; xx = X + k * w * math.cos(a); yy = Y - k * w * math.sin(a) * -1; e = 'c' if i in (0, m) or j == na else f; z = 0 if e == 'c' else .018 * (1 if f else -1) * math.sqrt(1 - k * k); ci, si = math.cos(inc), math.sin(inc); return P.n((q, i, j, e), (x0 + s * xx * ci - yy * si * 0, yy + xx * si * 0, z), (k * w + q, t))
            for i in range(m):
                for j in range(na): c = [nd(i, j), nd(i, j + 1), nd(i + 1, j + 1), nd(i + 1, j)]; P.f(*(c if (f == 1) == (q % 2 == 1) else c[::-1]))
    return P, {k: 1 for k in P.i if k[2] == 0 and (k[1] <= 2 or k[3] == 'c' and k[1] == 0)}
SORTES = {'chemise': 0, 'calecon': 1, 'torchon': 2, 'chaussettes': 3, 'couverture': 4}
def bords(V, F, A, ep):   # l'épaisseur du tissu sur les bords libres : ourlets, poignets, encolure
    c = {(a, b) for f in F for a, b in zip(f, list(f[1:]) + [f[0]])}; B = [(a, b) for a, b in c if (b, a) not in c]; I = sorted({i for e in B for i in e}); n = normales(V, F); m = {i: len(V) + k for k, i in enumerate(I)}; q = A[I].copy(); q[:, 0] *= .7
    return np.r_[V, V[I] - n[I] * ep], list(F) + [[b, a, m[a], m[b]] for a, b in B], np.r_[A, q], I
if OUT == 'glb':
    S = scene()
    for f in sys.argv[3:]:
        d = np.load(f, allow_pickle=True); V, A, U = d['V'], d['A'], d['U']; F = [list(map(int, q)) for q in d['F']]; nom = str(d['nom']); ob = maille(S, nom, V, F); me = ob.data
        for p in me.polygons: p.use_smooth = True
        c = me.color_attributes.new('aux', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[A, np.ones(len(V))].astype('f4').ravel()); me.color_attributes.active_color = c; i = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', i); me.uv_layers.new(name='uv').data.foreach_set('uv', U[i].astype('f4').ravel()); print(nom, len(V), 'points', V.min(0).round(2), V.max(0).round(2))
    bpy.ops.export_scene.gltf(filepath=QUOI, export_format='GLB', export_yup=False, export_materials='NONE', export_texcoords=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=False)
else:
    r = np.random.default_rng(5); k = {}
    if QUOI == 'chemise': P, pin = chemise(o('pas', .019)); k = dict(masse=.22, plie=.35, tend=14, cis=3.5, epais=.005); ep = .0014
    elif QUOI == 'calecon': P, pin = calecon(o('pas', .019)); k = dict(masse=.26, plie=.45, tend=14, cis=3.5, epais=.005, souffle=(.08, .45)); ep = .0018
    elif QUOI == 'torchon': P, pin = nappe(o('pas', .016), .50, .46, .30); k = dict(masse=.24, plie=.5, tend=15, cis=3, epais=.005, souffle=(.10, .9)); ep = .0012
    elif QUOI == 'chaussettes': P, pin = chaussettes(o('pas', .012)); k = dict(masse=.30, plie=14, tend=20, cis=9, epais=.003, souffle=(.03, .06)); ep = .0025
    else: P, pin = nappe(o('pas', .026), 1.42, .92, .78); k = dict(masse=.55, plie=1.4, tend=20, cis=5, epais=.008, souffle=(.12, .7)); ep = .0045
    V, U, F = np.array(P.V, float), np.array(P.U, float), P.F; w = np.zeros(len(V)); I = [P.i[c] for c in pin]; w[I] = 1; R = V.copy(); V = V + r.normal(0, .0016, V.shape); V[I] = R[I]
    if QUOI in ('chemise', 'calecon'):   # pincé sur la corde : les deux épaisseurs s'y rejoignent, un petit pli sous chaque épingle
        for c in {round(R[i, 0] / .1) for i in I}: J = [i for i in I if round(R[i, 0] / .1) == c]; m = R[J, 0].mean(); V[J, 0] = m + (R[J, 0] - m) * .55; V[J, 1] = -.004; V[J, 2] *= .12
    if QUOI in ('couverture', 'torchon'): V[:, 0] *= .90 if QUOI == 'couverture' else .94; V[:, 2] += .030 * np.sin(U[:, 0] * (15 if QUOI == 'couverture' else 27) + 1 + .6 * np.sin(U[:, 0] * 7)) * np.clip(np.abs(U[:, 1]) / .3, 0, 1)   # froncée : elle glisse toujours un peu sur la corde
    corps = [] if QUOI not in ('couverture', 'torchon') else [(lambda a: (np.array([[x, -.011 + .0045 * math.cos(t), .0045 * math.sin(t)] for x in (-1.2, 1.2) for t in np.arange(8) * math.pi / 4]), [[i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i] for i in range(8)]))(0)]
    print(QUOI, len(V), 'points', len(F), 'cases', len(I), 'épinglés', flush=True); D = tombe(V, F, w, int(o('N', 150)), repos=R, corps=corps, **k); D = lisse(D, F, 1); av = np.array([1. if c[-1] == 1 or c[-1] == 0 and False else 0. for c in P.i]) if QUOI != 'calecon' else np.array([1. if c[2] == 1 else 0. for c in P.i]); av = av if QUOI not in ('couverture', 'torchon') else (U[:, 1] > 0) * 1.
    A = np.c_[creux(D, F), (SORTES[QUOI] + .25 + .5 * av) / 8, np.clip(-D[:, 1], 0, 1.3) / 1.3]; V, F, A, I = bords(D, F, A, ep); np.savez(OUT, V=V, F=np.array([f if len(f) == 4 else list(f) + [f[-1]] for f in F]), A=A, U=np.r_[U, U[I]], nom=QUOI); print(QUOI, len(V), 'points', V.min(0).round(3), V.max(0).round(3), 'creux', A[:, 0].min().round(2), A[:, 0].mean().round(2))
