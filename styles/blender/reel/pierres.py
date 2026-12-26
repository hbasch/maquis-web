# pierres.py <camp.glb> : toutes les pierres du camp, refaites d'après la photo de la cuisine de la Baraque Feuilles (1943). C'étaient des galets ronds, et ceux du talus
# flottaient quand la neige de février a fondu. Le Vercors donne un calcaire en bancs : derrière la cuisine, des dalles cassées sortent du talus, et leurs débris anguleux
# traînent au pied. Trois lots : les bancs du talus, posés à la main le long de la pente ; les éboulis et les deux tas contre l'abri, lâchés et tombés pour de vrai
# (moteur de chocs de Blender) sur le sol de novembre et contre les rondins ; le rond du foyer et les cinq pierres du toit, à leur place d'avant.
# sol_novembre.json : la hauteur du sol, lue dans le jeu (J.haut), tous les 20 cm. COLOR_0 : rouge = creux, vert = teinte de la pierre, bleu = 1 pour un banc en place.
import sys, os, math, json, numpy as np, bpy
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
from scipy.ndimage import map_coordinates
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import Glb, bruit, mailler, alleger
bpy.ops.wm.read_factory_settings(use_empty=True); G = Glb(sys.argv[1]); rng = np.random.default_rng(1943)
if G.marque('pierre').get('dalles'): sys.exit('pierres déjà faites')
h_ = json.load(open(os.path.join(ICI, 'sol_novembre.json'))); SOL = np.array(h_['h']).reshape(h_['nz'], h_['nx'])
def sol(x, z): u = min(max((x - h_['x0']) / h_['p'], 0), h_['nx'] - 1.001); v = min(max((z - h_['z0']) / h_['p'], 0), h_['nz'] - 1.001); i, j = int(u), int(v); a, b = u - i, v - j; return (SOL[j, i] * (1 - a) + SOL[j, i + 1] * a) * (1 - b) + (SOL[j + 1, i] * (1 - a) + SOL[j + 1, i + 1] * a) * b
def pente(x, z, e=.12): return np.array([sol(x + e, z) - sol(x - e, z), sol(x, z + e) - sol(x, z - e)]) / (2 * e)

def dalle(L, T, D, n, vive=1., eclats=(2, 5)):
    """Un bloc de calcaire : deux faces de clivage presque parallèles, des côtés cassés net, les lits marqués en petites marches ; n triangles."""
    a, b, c = L / 2, T / 2, D / 2; g = rng.random() * 99; pl = [(np.array([rng.normal(0, .05), 1, rng.normal(0, .05)]), b), (np.array([rng.normal(0, .05), -1, rng.normal(0, .05)]), b)]; m = rng.integers(5, 8); t0 = rng.random() * 6.28; cotes = []
    for t in [0, math.pi / 2, math.pi, -math.pi / 2] + [t0 + 2 * math.pi * i / 3 for i in range(m - 4)]:   # une boîte de travers, un ou deux pans coupés
        t += rng.normal(0, .16); k = rng.normal(0, .13); r = math.hypot(a * math.cos(t), c * math.sin(t)) if len(cotes) > 3 else abs(a * math.cos(t)) + abs(c * math.sin(t)) * .92; cotes.append((np.array([math.cos(t), k, math.sin(t)]), r * rng.uniform(.88, 1.0)))
    for _ in range(rng.integers(*eclats)): t = rng.random() * 6.28; k = rng.choice([-1, 1]) * rng.uniform(.6, 1.6); q = np.array([math.cos(t), k, math.sin(t)]); pl.append((q, (abs(a * q[0]) + abs(c * q[2]) + b * abs(k)) * rng.uniform(.70, .86)))
    h = max(T / 9, max(L, D) / 40); e = 2.2 * h; X = [np.arange(-v - e, v + e + h, h) for v in (a * 1.06 + .22 * c, b * 1.12, c * 1.06 + .22 * a)]; P = np.stack(np.meshgrid(*X, indexing='ij'), -1); d = np.full(P.shape[:-1], -9.)
    for q, o in pl: d = np.maximum(d, (P @ q - o) / np.linalg.norm(q))
    lit = P[..., 1] / max(.024, T * .22) + g + .5 * bruit(P * 4 + g); f = np.floor(lit); pas = bruit(np.stack([f, f * 0, f * 0], -1) * 7.3 + g) - .5
    for q, o in cotes: d = np.maximum(d, (P @ q - o * (1 + .13 * vive * pas)) / np.linalg.norm(q))
    k = min(1, T / .10); d = d + .024 * k * (bruit(P * 8 + g) - .5) + .012 * k * (bruit(P * 21 + g) - .5) + .006 * k * (bruit(P * 47 + g) - .5); V, Q = alleger(*mailler(d, X), n); m = V[Q].mean(1); w = np.cross(V[Q[:, 1]] - V[Q[:, 0]], V[Q[:, 2]] - V[Q[:, 0]]); w *= .8 * h / (np.linalg.norm(w, axis=1)[:, None] + 1e-12); lit = lambda p: map_coordinates(d, ((p - [x[0] for x in X]) / h).T, order=1, mode='nearest'); Q = np.where((lit(m + w) < lit(m - w))[:, None], Q[:, ::-1], Q); return V, Q
def base(ax, y=(0, 1, 0)): x = np.array(ax, float); x /= np.linalg.norm(x); y = np.array(y, float); z = np.cross(x, y); z /= np.linalg.norm(z); return np.stack([x, np.cross(z, x), z], 1)

# les pierres d'avant : où, et de quelle taille
A, P, F = G.maille('pierre'); u, inv = np.unique(P.round(4), axis=0, return_inverse=True); W = inv.ravel()[F]; k, l = connected_components(coo_matrix((np.ones(2 * len(W)), (np.r_[W[:, 0], W[:, 1]], np.r_[W[:, 1], W[:, 2]])), shape=(len(u), len(u))), directed=False)
AV = np.array([[*(u[l == i].min(0) + u[l == i].max(0)) / 2, *np.ptp(u[l == i], axis=0)] for i in range(k)]); toit = AV[:, 1] > 1.5; foyer = (AV[:, 0] > 2.4) & (AV[:, 0] < 4.2) & (AV[:, 2] > -1.75) & ~toit; abri = (AV[:, 0] < -3.9) & ~toit
LOT = []   # (V, Q, matrice, lot) : lot 0 posé, 1 à lâcher, 2 banc
def pose(V, Q, R, p, lot): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = p; LOT.append([V, Q, M, lot])
for x, y, z, L, T, D in AV[foyer]:   # le rond du foyer : des blocs trapus, calés dans la cendre
    V, Q = dalle(max(L, D) * 1.12, T * .92, min(L, D) * 1.0, 170); t = math.atan2(z + 1.05, x - 3.3); pose(V, Q, base([-math.sin(t) + rng.normal(0, .3), 0, math.cos(t) + rng.normal(0, .3)], [rng.normal(0, .12), 1, rng.normal(0, .12)]), [x, y - T * .05, z], 0)
for x, y, z, L, T, D in AV[toit]: V, Q = dalle(max(L, D) * 1.15, T * .85, min(L, D) * 1.1, 110); a = rng.random() * 6.28; pose(V, Q, base([math.cos(a), 0, math.sin(a)]), [x, y - T * .08, z], 0)

# l'affleurement : cinq bancs empilés, cassés de loin en loin, chacun un peu en retrait de celui du dessous ; la pente l'est deux fois plus, si bien qu'il en sort comme un nez de roche
LITS = []; y0 = -.02; TETES = [2.05, 4.92]
def pied(x, y):   # où la pente passe la hauteur y ; devant le billot du couvercle noir, on recule
    zz = np.linspace(-1.7, -4.6, 200); hh = np.array([sol(x, q) for q in zz]); i = np.argmax(hh > y); return min(zz[i], -2.93 + 1.2 * max(0, abs(x - 3.52) - .30)) if hh[i] > y else None
for n in range(5):
    T0 = rng.uniform(.125, .175); a_, b_ = TETES[0] + n * .13 + rng.uniform(-.15, .15), TETES[1] - n * .10 + rng.uniform(-.15, .12)
    for x, fin, plein in ((a_, b_, .97), (6.02 + rng.uniform(0, .1), 6.85, .75 if n < 4 else 0)):   # à droite du grand couvercle, il n'en ressort qu'un bout
        while x < fin - .15:
            L = min(rng.uniform(.36, .92), fin - x + .1); xc = x + L / 2; x += L * rng.uniform(.95, 1.0); y = y0 + T0 / 2 + .050 * (xc - 3.6)
            if rng.random() > plein: continue
            zb, zf = pied(xc, .10 + .05 * (xc - 3.6) if xc < 5 else .22), pied(xc, max(y, .02))
            if zb is None or zf is None: continue
            zf = zb + (zf - zb) * .52 + rng.normal(0, .022); g = pente(xc, zf, .3); s = np.linalg.norm(g) + 1e-6; am = np.array([g[0] * .6, 0, min(g[1], -.2)]); am /= np.linalg.norm(am); D = .66 + .05 * n; V, Q = dalle(L * 1.03, T0 * rng.uniform(.93, 1.03), D, int(190 + 240 * L), 1., (1, 3)); tg = np.cross([0, 1, 0], am); tg = tg if tg[0] > 0 else -tg; t = rng.normal(0, .06); tg = tg * math.cos(t) + am * math.sin(t)
            pose(V, Q, base(tg + np.array([0, .05, 0]), [-.05 + rng.normal(0, .010), 1, .03 + rng.normal(0, .015)]), np.array([xc, y, zf]) + am * (D / 2 - .07), 2); LITS.append((xc, y, zf))
    y0 += T0 * .96
print(len(LITS), 'dalles en place dans le talus')

# devant l'abri, trois couchages roulés attendent le départ, à la fin de l'histoire : aucune pierre n'y tombe (a : le long de l'abri, b : vers le camp, en mètres)
ab = lambda P: (np.asarray(P, float) - [-6.56, -4.17]) @ [[.847, -.53], [.53, .847]]
def couchages(P, m=0): a, b = ab(P).T; return (a > .80 - m) & (a < 1.92 + m) & (b > .58 - m) & (b < 1.36 + m)

# les éboulis au pied, et les deux tas contre l'abri : lâchés un peu au-dessus de leur place
def lacher(x, z, L, T, D, n):
    V, Q = dalle(L, T, D, n); a = rng.random() * 6.28; haut = sol(x, z)
    for V2, _, M, lot in LOT:
        if lot == 2: continue
        d = np.hypot(M[0, 3] - x, M[2, 3] - z); r = np.linalg.norm(V2[:, [0, 2]], axis=1).max() + max(L, D) / 2
        if lot == 1 and d < r: haut = max(haut, M[1, 3] + (np.ptp(V2[:, 1]) + T) / 2)
        elif lot == 0 and d < r and M[1, 3] < 1.5: haut = max(haut, M[1, 3] + .12)
    R = np.array(Euler((rng.normal(0, .25), a, rng.normal(0, .25)), 'YXZ').to_matrix())
    if not couchages([[x, z]], .06)[0]: pose(V, Q, R, [x, haut + T / 2 + .03, z], 1)
for x, y, z, L, T, D in sorted(AV[abri].tolist(), key=lambda q: q[1]): L, D = max(L, D) * rng.uniform(1.0, 1.3), min(L, D) * rng.uniform(.8, 1.05); lacher(x, z, L, min(T, L * .5) * rng.uniform(.62, .9), D, int(70 + 220 * L))
for i in range(74):   # les débris : gros près de la roche, petits plus loin
    x = rng.uniform(1.75, 5.0) if rng.random() < .82 else rng.uniform(5.95, 6.8); zb = pied(x, .10 + .05 * (x - 3.6) if x < 5 else .22)
    if zb is None: continue
    r = rng.exponential(.20); z = zb + .16 + r
    if abs(x - 5.42) < .50 or math.hypot(x - 3.52, z + 2.66) < .34 or z > -1.95 or r > .75: continue
    L = max(.07, min(.42, .10 + rng.exponential(.10)) * (1.15 - .9 * r)); lacher(x, z, L, L * rng.uniform(.30, .55), L * rng.uniform(.6, .95), int(60 + 230 * L))

# la chute
sc = bpy.context.scene; sc.gravity = (0, -9.81, 0); bpy.ops.rigidbody.world_add(); sc.rigidbody_world.point_cache.frame_end = 200; sc.rigidbody_world.substeps_per_frame = 20; sc.rigidbody_world.solver_iterations = 30
def corps(V, Q, M, actif):
    me = bpy.data.meshes.new('c'); me.from_pydata(np.asarray(V).tolist(), [], np.asarray(Q).tolist()); me.update(); o = bpy.data.objects.new('c', me); sc.collection.objects.link(o); o.matrix_world = Matrix(M.tolist()); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.rigidbody.object_add(type='ACTIVE' if actif else 'PASSIVE'); r = o.rigid_body; r.collision_shape = 'CONVEX_HULL' if actif is not None else 'MESH'; r.friction = .95; r.restitution = 0; r.use_margin = True; r.collision_margin = .003
    if actif: r.mass = 5; r.linear_damping = .25; r.angular_damping = .5
    o.select_set(False); return o
I4 = np.eye(4); nx, nz = h_['nx'], h_['nz']; corps([[h_['x0'] + i * h_['p'], SOL[j, i], h_['z0'] + j * h_['p']] for j in range(nz) for i in range(nx)], [[j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1] for j in range(nz - 1) for i in range(nx - 1)], I4, None)
for nom in ('rondin', 'planche'): _, V, Q = G.maille(nom); m = (np.abs(V[Q][:, :, 0].mean(1) + 6.6) < 3.2) & (np.abs(V[Q][:, :, 2].mean(1) + 4.4) < 2.6); w = np.unique(Q[m]); z = np.zeros(len(V), int); z[w] = np.arange(len(w)); len(w) and corps(V[w], z[Q[m]], I4, None)
coin = [(a, y, b) for a in (.80, 1.92) for y in (-.2, 1.5) for b in (.58, 1.36)]; corps([[-6.56 + .847 * a - .53 * b, y, -4.17 + .53 * a + .847 * b] for a, y, b in coin], [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)], I4, False)
OB = [corps(V, Q, M, lot == 1) for V, Q, M, lot in LOT]
for f in range(1, 201): sc.frame_set(f)
garde = []; loin = 0; bilan = []
for o, (V, Q, M, lot) in zip(OB, LOT):
    N = np.array(o.matrix_world); d = np.hypot(N[0, 3] - M[0, 3], N[2, 3] - M[2, 3])
    if lot == 1: bilan.append((round(M[0, 3], 1), round(M[2, 3], 1), round(d, 2), round(N[1, 3] - sol(N[0, 3], N[2, 3]), 2)))
    if lot == 1 and (d > .95 or N[1, 3] < sol(N[0, 3], N[2, 3]) - .25 or (abs(N[0, 3] - 5.42) < .40 and N[2, 3] > -2.6)): loin += 1; continue
    S = V @ N[:3, :3].T + N[:3, 3]
    if lot == 1 and couchages(S[S[:, 1] > sol(N[0, 3], N[2, 3]) + .02][:, [0, 2]], -.02).any(): loin += 1; continue
    if lot == 1: N[1, 3] -= .012   # un peu enfoncée dans l'humus
    garde.append((V, Q, N, lot))
print(len(garde), 'pierres,', loin, 'roulées trop loin, ôtées'); print(sorted(bilan, key=lambda q: -q[2])[:44] if os.environ.get('DIRE') else '')

# une seule maille : arêtes vives gardées (au-delà de 38 degrés), creux calculés contre le sol et les voisines
TV, TQ, TG = [], [], []; n0 = 0
for V, Q, M, lot in garde: V2 = V @ M[:3, :3].T + M[:3, 3]; TV.append(V2); TQ.append(Q + n0); TG += [(rng.random(), float(lot == 2))] * len(Q); n0 += len(V2)
V, Q, TG = np.concatenate(TV), np.concatenate(TQ), np.array(TG); fn = np.cross(V[Q[:, 1]] - V[Q[:, 0]], V[Q[:, 2]] - V[Q[:, 0]]); ai = np.linalg.norm(fn, axis=1); fn /= ai[:, None] + 1e-12; hs = np.array([sol(a, c) for a, _, c in V]); ok = (V[:, 1] - hs)[Q].max(1) > -.17; Q, fn, ai, TG = Q[ok], fn[ok], ai[ok], TG[ok]   # ce qui est sous terre ne sert pas
par = [[] for _ in range(len(V))]; [par[v].append(i) for i, q in enumerate(Q) for v in q]; som = {}; SP, SN, SG, SQ = [], [], [], np.zeros_like(Q)
for i, q in enumerate(Q):
    for j, v in enumerate(q):
        w = np.array([f for f in par[v] if fn[f] @ fn[i] > .788]); n = (fn[w] * ai[w, None]).sum(0); n /= np.linalg.norm(n) + 1e-12; c = (int(v), *np.round(n * 24).astype(int).tolist())
        if c not in som: som[c] = len(SP); SP.append(V[v]); SN.append(n); SG.append(TG[i])
        SQ[i, j] = som[c]
SP, SN, SG = np.array(SP), np.array(SN), np.array(SG); terre = [[h_['x0'] + i * h_['p'], SOL[j, i], h_['z0'] + j * h_['p']] for j in range(nz) for i in range(nx)]
arbre = BVHTree.FromPolygons([Vector(q) for q in V] + [Vector(q) for q in terre], [tuple(map(int, q)) for q in Q] + [(len(V) + j * nx + i, len(V) + (j + 1) * nx + i, len(V) + (j + 1) * nx + i + 1, len(V) + j * nx + i + 1) for j in range(nz - 1) for i in range(nx - 1)])
R = rng.normal(size=(22, 3)); R /= np.linalg.norm(R, axis=1)[:, None]; ao = np.zeros(len(SP))
for i, (p, n) in enumerate(zip(SP, SN)): po = R @ n; Lr = R * np.sign(po)[:, None]; po = np.abs(po) + .05; ao[i] = sum(w for r, w in zip(Lr, po) if arbre.ray_cast(Vector(p + n * .005), Vector(r), .35)[0] is None) / po.sum()
col = np.c_[np.clip(.16 + .94 * ao, 0, 1), SG[:, 0], SG[:, 1], np.ones(len(SP))]; print(len(SQ), 'triangles,', len(SP), 'points ; creux', np.percentile(ao, [5, 50, 95]).round(2))
G.remplace('pierre', SP, SN, SQ, col, extras={'dalles': 1}); G.sauve(sys.argv[1])
