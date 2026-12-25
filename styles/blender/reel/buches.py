"""Le bois de chauffage : rondins sciés, moitiés et quartiers fendus à la hache, et le tas de novembre contre l'abri, tombé dans un calcul de chocs entre les piquets et le mur.
Modèle : la cabane des Carteaux (camp C3 du Vercors), où le tas monte à hauteur de hanche. Images du bois : bois_fendu.py.
Chaque pièce est couchée selon x, le cœur du rondin sur l'axe. Trois matières : rondin (l'écorce), bout (scié), fendu (la face ouverte). Couleur de point : x l'ombre des voisins, y la teinte.
Usage : python buches.py <sortie.glb>"""
import bpy, sys, math, numpy as np
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
OUT = sys.argv[-1]; al = np.random.default_rng(43); PI = math.pi
bruit = lambda *p: noise.noise(Vector(p))   # -1 à 1

def buche(a0, a1, R, L, g, nx=6, na=8, nr=4, ouvert=None, du=None):
    """Le secteur a0..a1 d'un rondin de rayon R et de longueur L. ouvert : un morceau du dedans, sans écorce (rayon où il s'arrête). du : où commence l'image de la fente (.69 : sans le nœud)."""
    plein = a1 - a0 > 6.28; X = np.linspace(-L / 2, L / 2, nx + 1); s = g * 7.31; pente = [[al.uniform(-.055, .055) for _ in 'yz'] for _ in 'ab']; rot = al.uniform(0, 2 * PI); dec = al.random(); tone = al.random()
    ray = lambda t, x: R * (1 + .055 * bruit(math.cos(t) * 1.1 + s, math.sin(t) * 1.1, x * 3) + .022 * bruit(math.cos(t) * 3.4, math.sin(t) * 3.4 + s, x * 8))
    coeur = lambda x: (.006 * bruit(x * 3.1, s, 1.), .006 * bruit(x * 3.1, s, 5.))
    def pt(t, k, x, h=0., n=(0, 0)):   # k : 0 au cœur, 1 à l'écorce ; h : la face n'est pas plane
        r = ray(t, x) * k * (ouvert or 1); cy, cz = coeur(x); y, z = cy + r * math.cos(t) + n[0] * h, cz + r * math.sin(t) + n[1] * h; q = pente[int(x > 0)]; b = abs(2 * x / L) ** 6; return (x + b * (q[0] * y + q[1] * z), y, z)
    M = {k: ([], [], []) for k in ('rondin', 'bout', 'fendu')}
    T = np.linspace(a0, a1, (na if not plein else na) + 1)
    if not ouvert:   # l'écorce
        P, F, U = M['rondin']
        for x in X:
            for t in T: P.append(pt(t, 1, x)); U.append((t * R / .35 + dec, x + dec * 3))
        n = len(T); F += [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(nx) for j in range(n - 1)]
    faces = []
    if not plein:   # les faces fendues ; une moitié n'en a qu'une, d'un bord à l'autre
        P, F, U = M['fendu']; demi = abs(a1 - a0 - PI) < .01; du = al.random() if du is None else du
        for t, c in (((a1, 1),) if demi else ((a0, -1), (a1, 1))):
            N = (-math.sin(t) * c, math.cos(t) * c); K = [k for k in np.linspace(1, -1 if demi else 0, (2 if demi else 1) * nr + 1)]; b = len(P); ligne = []
            for x in X:
                l = []
                for k in K:
                    w = 1 - abs(k) ** 6 if demi else (4 * k * (1 - k)) ** .5; h = (.0065 * bruit(x * 4.2, k * 2.2 + s, 3. + c) + .0040 * bruit(x * 2., k * 9 + s, 7. + c)) * w
                    p = pt(t if k >= 0 else a0, abs(k), x, h, N); P.append(p); l.append(p); U.append((x / .5 + .5 + du, .5 + .5 * k * (ouvert or 1) * (.97 if not ouvert else 1) * (1 if c > 0 else -1)))
                ligne.append(l)
            n = len(K); Q = [(b + i * n + j, b + (i + 1) * n + j, b + (i + 1) * n + j + 1, b + i * n + j + 1) for i in range(nx) for j in range(n - 1)]; F += Q if c > 0 else [q[::-1] for q in Q]; faces.append((t, c, ligne))
        if ouvert:   # la troisième face : celle qui l'a séparé du morceau à écorce
            b = len(P); n = 4
            for x in X:
                A, B = np.array(pt(a0, 1, x)), np.array(pt(a1, 1, x))
                for j in range(n): q = A + (B - A) * j / (n - 1); h = .005 * bruit(x * 4, j * 1.3 + s, 11.) * (0 < j < n - 1); m = (a0 + a1) / 2; P.append((q[0], q[1] + math.cos(m) * h, q[2] + math.sin(m) * h)); U.append((x / .5 + .2 + du, .12 + .5 * j / (n - 1)))
            F += [(b + i * n + j, b + i * n + j + 1, b + (i + 1) * n + j + 1, b + (i + 1) * n + j) for i in range(nx) for j in range(n - 1)]
    P, F, U = M['bout']   # les deux bouts sciés : le contour, puis un éventail depuis le milieu
    for e, x in ((0, X[0]), (nx, X[-1])):
        if plein: C = [pt(t, 1, x) for t in T[:-1]]; mil = pt(0, 0, x)
        else:
            C = [] if ouvert else [pt(t, 1, x) for t in T]
            if len(faces) == 1: C += faces[0][2][e][1:-1]
            else: C += faces[1][2][e][0 if ouvert else 1:-1] + [pt(a0, 0, x)] + faces[0][2][e][-2:: -1][:None if ouvert else -1]
            mil = tuple(np.mean(C, 0))
        cy, cz = coeur(x); b = len(P)
        for p in [mil] + C: y, z = p[1] - cy, p[2] - cz; t = math.atan2(z, y); r = math.hypot(y, z) / ray(t, x) * .487; P.append(p); U.append((.5 + r * math.cos(t + rot), .5 + r * math.sin(t + rot)))
        n = len(C); F += [((b, b + 1 + (i + 1) % n, b + 1 + i) if e == 0 else (b, b + 1 + i, b + 1 + (i + 1) % n)) for i in range(n)]
    c = np.mean([p for P, _, _ in M.values() for p in P], 0)   # chaque face regarde dehors
    for P, F, _ in M.values():
        for i, f in enumerate(F):
            q = np.array([P[k] for k in f])
            if np.dot(np.cross(q[1] - q[0], q[2] - q[0]), q.mean(0) - c) < 0: F[i] = f[::-1]
    return {k: v for k, v in M.items() if v[0]}, tone

S = bpy.context.scene
def vide(): bpy.ops.wm.read_factory_settings(use_empty=True); global S; S = bpy.context.scene
MAT = lambda n: bpy.data.materials.get(n) or bpy.data.materials.new(n)
def pose(nom, mat, P, F, U, A):
    me = bpy.data.meshes.new(nom); me.from_pydata([tuple(p) for p in P], [], [tuple(f) for f in F]); me.validate(); uv = me.uv_layers.new(name='UVMap'); idx = np.zeros(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', idx); uv.data.foreach_set('uv', np.array(U, 'f4')[idx].ravel())
    c = me.color_attributes.new('aux', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.c_[np.array(A, 'f4'), np.ones(len(P))].astype('f4').ravel()); me.color_attributes.active_color = c
    for p in me.polygons: p.use_smooth = mat != 'bout'
    me.materials.append(MAT(mat)); o = bpy.data.objects.new(nom, me); S.collection.objects.link(o); return o

# ---------- le tas : on jette les bûches entre le mur, les piquets et deux garde-fous, puis on relève leur place
def monde(images, u0=2.995, u1=3.505):
    """Le sol du jeu, le mur de l'abri, un garde-fou devant, les deux piquets et leurs deux perches (reel/recolte.js)."""
    global corps, bloc
    G = np.array([[-.013, -.009, -.004, -.002, -.009, -.013, -.006, -.007, -.011, -.016, -.014, -.012, -.008, -.012, -.018, -.018, -.016, -.013, -.009, .012, .034, .037, .018, .004, -.002, 0, 0, .003, .005, .021, .049, .06, .05],
        [-.013, -.008, 0, .003, .006, .011, .015, .009, .008, .008, .009, .01, .009, .008, .003, .003, -.001, -.001, .006, .031, .046, .042, .021, .009, .006, .007, .01, .012, .014, .025, .051, .071, .072],
        [-.005, -.003, -.002, .01, .023, .047, .053, .045, .042, .05, .046, .043, .041, .041, .041, .038, .031, .03, .038, .058, .073, .063, .042, .029, .025, .024, .028, .03, .034, .043, .069, .105, .116],
        [.017, .009, .009, .02, .041, .072, .091, .097, .088, .091, .092, .089, .088, .086, .086, .082, .078, .074, .073, .085, .1, .097, .076, .059, .053, .052, .053, .053, .06, .085, .12, .149, .159],
        [.02, .017, .026, .041, .065, .104, .125, .137, .14, .141, .144, .144, .143, .14, .136, .129, .125, .118, .111, .115, .127, .133, .12, .1, .088, .082, .082, .092, .112, .142, .175, .195, .203]])   # le sol du jeu sous le tas (jeu : J.haut), u de 3,02 à 3,46 par 11 cm, v de 0 à 3,2 par 10 cm
    U = 3.02 + .11 * np.arange(5); V = .1 * np.arange(33); bpy.ops.rigidbody.world_add(); w = S.rigidbody_world; w.substeps_per_frame = 12; w.solver_iterations = 24; S.gravity = (0, 0, -9.81); S.frame_end = images; w.point_cache.frame_end = images
    def corps(o, actif, forme, **k):
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.rigidbody.object_add(type='ACTIVE' if actif else 'PASSIVE'); b = o.rigid_body; b.collision_shape = forme; b.friction = .75; b.restitution = 0; b.use_margin = True; b.collision_margin = .0015
        for a, v in k.items(): setattr(b, a, v)
        return o
    def bloc(c, d, **k): x, y, z = np.array(d) / 2; P = [(c[0] + a * x, c[1] + b * y, c[2] + e * z) for a in (-1, 1) for b in (-1, 1) for e in (-1, 1)]; return corps(pose('mur', 'mur', P, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], [(0, 0)] * 8, [(1, 1, 1)] * 8), False, 'MESH', **k)
    corps(pose('sol', 'sol', [(u, v, G[i, j]) for i, u in enumerate(U) for j, v in enumerate(V)], [(i * 33 + j, (i + 1) * 33 + j, (i + 1) * 33 + j + 1, i * 33 + j + 1) for i in range(4) for j in range(32)], [(0, 0)] * 165, [(1, 1, 1)] * 165), False, 'MESH', friction=.9)
    bloc((u0 - .1, 1.6, 2.5), (.2, 5, 7), friction=.05); bloc((u1 + .1, 1.6, 2.5), (.2, 5, 7), friction=.05); bloc((3.24, 1.6, -.3), (1.2, 5, .4))
    def perche(a, b, r): a, b = Vector(a), Vector(b); q = (b - a).to_track_quat('Z', 'Y').to_matrix(); l = (b - a).length; k = 10; P = [tuple(a + q @ Vector((r * math.cos(2 * PI * j / k), r * math.sin(2 * PI * j / k), h * l))) for h in (0, 1) for j in range(k)]; return corps(pose('perche', 'mur', P, [(j, (j + 1) % k, k + (j + 1) % k, k + j) for j in range(k)] + [tuple(range(k))[::-1], tuple(range(k, 2 * k))], [(0, 0)] * 2 * k, [(1, 1, 1)] * 2 * k), False, 'CONVEX_HULL')
    for s in (-1, 1): perche((3.24 + .02 * s, 1.25 + .43 * s, -.2), (3.21, 1.25 + .47 * s, .96 + .03 * s), .034); perche((3.24 + .125 * s, .71, .09 + .05 * s), (3.24 + .115 * s, 1.81, .09 + .05 * s), .052)
    return G, U, V
def tombe(images, B):
    for f in range(1, images + 1): S.frame_set(f)
    D = bpy.context.evaluated_depsgraph_get(); return [np.array(o.evaluated_get(D).matrix_world) for o in B]
def jete(P, lieu, tour, masse):
    me = bpy.data.meshes.new('b'); me.from_pydata([tuple(p) for p in P], [], []); o = bpy.data.objects.new('buche', me); S.collection.objects.link(o); o.location = lieu; o.rotation_euler = tour; return corps(o, True, 'CONVEX_HULL', mass=masse, linear_damping=.12, angular_damping=.35)

def tas(n=118, images=150):
    G, U, V = monde(images); bloc((3.24, .24, 2.5), (.6, .16, 7), friction=.2); bloc((3.24, 2.96, 2.5), (.6, .16, 7), friction=.2); B = []; col, rang = 9, 0; k = 0
    while k < n:
        for c in range(col):
            if k >= n: break
            t = al.random(); R = al.uniform(.098, .132); L = al.uniform(.395, .440)
            if t < .10: a, na, ou, R = 2 * PI, 10, None, al.uniform(.045, .066)   # quelques rondins de branche, laissés entiers
            elif t < .24: a, na, ou = PI, 6, None
            elif t < .84: a, na, ou = al.uniform(1.25, 1.95), 4, None
            else: a, na, ou = al.uniform(1.2, 1.7), 3, .66
            M, tone = buche(0, a, R, L, 20 + k, nx=4, na=na, nr=2, ouvert=ou); mil = np.array((0, 0, 0.) if a > 6 else (0, R * .45 * math.cos(a / 2), R * .45 * math.sin(a / 2))); P = np.concatenate([np.array(M[q][0]) for q in M]) - mil
            o = jete(P, (3.245 + al.uniform(-.022, .022), .62 + c * .243 + .12 * (rang % 2), .30 + rang * .27), (al.uniform(0, 2 * PI), 0, al.uniform(-.05, .05) + (PI if al.random() < .5 else 0)), float(4.5 * a / PI * (R / .112) ** 2)); B.append((o, M, tone, mil)); k += 1
        rang += 1
    R = [(m, M, t, mil) for m, (_, M, t, mil) in zip(tombe(images, [b[0] for b in B]), B)]; print('tas', len(R), 'hauteur', round(max(m[2, 3] for m, *_ in R), 2)); return R, G, U, V
def reserve(D, images=150, essais=16):
    """Les dix moitiés de février, posées une à une entre les piquets : leur place à chacune, dans l'ordre où on les apporte. On garde l'essai le mieux rangé."""
    m = D.mean(0); mieux = (1e9, None)
    for e in range(essais):
        vide(); monde(images, 3.015, 3.467); r = np.random.default_rng(100 + e); B = []; pas = .245 + .035 * r.random()
        for n in range(10):
            k = n // 3; v = (n % 3 - 1) * pas if n < 9 else r.uniform(-.2, .2); B.append(jete(D - m, (3.24 + r.uniform(-.01, .01), 1.255 + v + r.uniform(-.02, .02), .28 + n * .17), ((PI if (n + k) % 2 else 0) + r.uniform(-.06, .06), 0, r.uniform(-.03, .03)), 2.3))
        M = tombe(images, B); note = sum(2 * (1 - abs(q[2, 2])) + 6 * abs(q[1, 0]) + 3 * abs(q[2, 0]) for q in M) + 6 * max(q[2, 3] for q in M) + 50 * any(abs(q[1, 3] - 1.255) > .36 for q in M)
        if note < mieux[0]: mieux = (note, M); print('essai', e, round(note, 2))
    return [Matrix(M.tolist()) @ Matrix.Translation(Vector(-m)) for M in mieux[1]]

def ombre(P, N, arbre, rayons=40, loin=.45):
    """La part du ciel que voit chaque point (0 : au fond du tas, 1 : dehors)."""
    d = np.random.default_rng(3).normal(size=(rayons, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); r = np.zeros(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        k = d + n * 1.02; k /= np.linalg.norm(k, axis=1, keepdims=True); o = Vector(p + n * .003); s = 0
        for q in k: h = arbre.ray_cast(o, Vector(q), loin); s += 1 if h[0] is None else (h[3] / loin) ** 1.5 * .8
        r[i] = s / rayons
    return r

if __name__ == '__main__':
    D = {}
    for v in range(2):
        for nom, a0, a1, z in ((f'billet{v}', 0, 2 * PI, 0.), (f'demi{v}', PI, 2 * PI, .045)):
            M, _ = buche(a0, a1, .112, .42, 3 + v * 5 + (z > 0), nx=6, na=18 if not z else 11, nr=4, du=(.69, .36)[v]); D[nom] = [(k, np.array(P) + (0, 0, z), F, Uv, [(1, .32 + .36 * v, 0)] * len(P)) for k, (P, F, Uv) in M.items()]
    place = reserve(np.concatenate([P for _, P, *_ in D['demi0']])); vide(); R, G, U, V = tas(); T = {}; tout = [[], []]
    for M4, M, tone, mil in R:
        for k, (P, F, Uv) in M.items(): Q = (np.array(P) - mil) @ M4[:3, :3].T + M4[:3, 3]; b = len(tout[0]); tout[0] += [tuple(q) for q in Q]; tout[1] += [tuple(b + i for i in f) for f in F]; T.setdefault(k, []).append((Q, F, Uv, tone))
    mur = [(2.985, -1, -1), (2.985, 4, -1), (2.985, 4, 3), (2.985, -1, 3)]; b = len(tout[0]); tout[0] += mur; tout[1].append((b, b + 1, b + 2, b + 3)); b = len(tout[0]); tout[0] += [(u, v, G[i, j]) for i, u in enumerate(U) for j, v in enumerate(V)]; tout[1] += [(b + i * 33 + j, b + (i + 1) * 33 + j, b + (i + 1) * 33 + j + 1, b + i * 33 + j + 1) for i in range(4) for j in range(32)]
    arbre = BVHTree.FromPolygons([Vector(p) for p in tout[0]], tout[1]); vide(); total = 0
    for k, l in T.items():
        P, F, Uv, A = [], [], [], []
        for Q, f, u, tone in l:
            N = np.zeros_like(Q); garde = []
            for q in f:
                n = np.cross(Q[q[1]] - Q[q[0]], Q[q[2]] - Q[q[0]]); N[list(q)] += n
                if k != 'bout' or n[0] > 0: garde.append(q)   # le bout contre le mur ne se voit jamais
            N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; b = len(P); P += list(Q); F += [tuple(b + i for i in q) for q in garde]; Uv += u; A += [(o, tone, 0) for o in ombre(Q, N, arbre)]
        pose(f'tas__{k}', k, P, F, Uv, A); total += sum(len(q) - 2 for q in F); print(k, len(P), 'points')
    print('triangles du tas', total)
    for nom, l in D.items():
        for k, P, F, Uv, A in l: pose(f'{nom}__{k}', k, P, F, Uv, A)
    for n, M in enumerate(place): o = bpy.data.objects.new(f'rang{n}', None); S.collection.objects.link(o); o.matrix_world = M
    bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_texcoords=True, export_normals=True); print('REUSSI', OUT)
