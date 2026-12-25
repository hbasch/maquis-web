# echarpe.py <hommes_jeu.glb> : l'écharpe du joueur, reprise sur la photo v06 (hiver 1944) : un tour de cou lâche, puis les deux pans qui se croisent sur la poitrine et rentrent dans la veste. Elle était faite de deux anneaux lisses et de deux bandes plates.
# Le tour de cou est une seule bande de laine froncée qui passe deux fois ; les pans suivent la chemise, sous le bord de la veste. Là où l'écharpe la cache, la chemise recule d'un centimètre pour lui faire de la place. Le fichier est corrigé sur place (la pièce est réécrite à la fin). À passer après poids.py et couture.py, une seule fois.
import bpy, sys, json, struct, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
b = bytearray(open(sys.argv[1], 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:]); T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def vue(k): a = J['accessors'][k]; v = J['bufferViews'][a['bufferView']]; t = np.dtype('<' + T[a['componentType']]); c = K[a['type']]; return np.ndarray((a['count'], c), t, bytes(B), v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * c, t.itemsize)).copy()
def piece(nom): i = [k for k, m in enumerate(J['meshes']) if m['name'] == nom][0]; no = [q for q in J['nodes'] if q.get('mesh') == i][0]; p = J['meshes'][i]['primitives'][0]; S, D = np.array(no['scale']), np.array(no['translation']); return vue(p['attributes']['POSITION']) / 32767. * S + D, vue(p['indices']).reshape(-1, 3).astype(int), p, S, D
X0, F0, p, S, D = piece('Weygand_foulard')
if 'TEXCOORD_0' in p['attributes']: sys.exit('écharpe déjà refaite')
A = {k: vue(a) for k, a in p['attributes'].items()}
arbre = lambda X, F: BVHTree.FromPolygons([tuple(v) for v in X], [tuple(int(i) for i in f) for f in F]); H, FH, ph, SH, DH = piece('Weygand_haut'); ch = vue(ph['attributes']['COLOR_0'])[:, 2] > 190
bas = lambda x: 1.352 - .75 * np.abs(x)   # le bas de l'écharpe, là où les pans se croisent
recul = ch * (H[:, 2] > .03) * lis(.004, .034, H[:, 1] - bas(H[:, 0])) * lis(.125, .095, np.abs(H[:, 0])); H[:, 2] -= .011 * recul; a_ = J['accessors'][ph['attributes']['POSITION']]; v_ = J['bufferViews'][a_['bufferView']]; q_ = np.ndarray((len(H), 3), '<i2', B, v_.get('byteOffset', 0) + a_.get('byteOffset', 0), (v_.get('byteStride') or 6, 2)); q_[:] = np.round((H - DH) / SH * 32767)
ve = FH[~ch[FH].any(1)]; sh = FH[ch[FH].all(1)]; pe, fp, *_ = piece('Weygand_peau'); vi, fv, *_ = piece('Weygand_visage')
VESTE = arbre(H, ve); dessous = [(H, sh), (pe, fp), (vi, fv)]; Xd = np.concatenate([x for x, _ in dessous]); Fd = np.concatenate([f + sum(len(x) for x, _ in dessous[:i]) for i, (_, f) in enumerate(dessous)]); DESSOUS = arbre(Xd, Fd); COU = arbre(np.concatenate([pe, vi]), np.concatenate([fp, fv + len(pe)]))
def bruit(x, g, n=5): r = np.random.RandomState(g); return sum(np.sin(x * f + r.rand() * 6.3) / f ** .8 for f in r.uniform(1, 6, n)) / 2.2
# 1. le tour de cou : la bande monte de quelques centimètres par tour, le second tour passe sur le premier
yc = lambda a: 1.499 - .025 * np.cos(a); C = np.array([0, .034]); NA, NS, NI = 150, 26, 5; tours = 1.86; a = np.linspace(-.30 * math.pi, -.30 * math.pi + tours * 2 * math.pi, NA); s = np.linspace(0, 1, NS); an = np.linspace(-math.pi, math.pi, 97)
def rayon(arb, a, y, loin=.26):   # la distance du cou, vue de dehors
    d = np.array([math.sin(a), 0, math.cos(a)]); o = np.array([C[0], y, C[1]]); g = arb.ray_cast(Vector(o + d * loin), Vector(-d)); return loin - g[3] if g[0] else np.nan
R = np.array([[rayon(COU, x, y) for y in np.linspace(1.42, 1.56, 29)] for x in an]); R = np.where(np.isfinite(R), R, np.nanmin(R)); R = np.minimum(R, .078)
for _ in range(4): R = np.maximum(R, (np.roll(R, 1, 0) + R + np.roll(R, -1, 0)) / 3); R[:, 1:-1] = np.maximum(R[:, 1:-1], (R[:, :-2] + R[:, 2:]) / 2)
def cou(a, y): i = (a + math.pi) % (2 * math.pi) / (2 * math.pi) * 96; j = np.clip((y - 1.42) / .14 * 28, 0, 27.999); i0, j0 = np.floor(i).astype(int) % 96, j.astype(int); u, v = i % 1, j - j0; return (R[i0, j0] * (1 - v) + R[i0, j0 + 1] * v) * (1 - u) + (R[i0 + 1, j0] * (1 - v) + R[i0 + 1, j0 + 1] * v) * u
AA, SS = np.meshgrid(a, s, indexing='ij'); tr = (AA - a[0]) / (2 * math.pi); devant = np.clip(np.cos(AA), 0, 1); haut_ = .050 + .008 * np.sin(AA * 1.3 + 1) + .006 * devant; y = yc(AA) + (SS - .5) * haut_ + (-.013 + .021 * lis(.45, 1.25, tr)) - .012 * devant * lis(1, 1.6, tr) + .004 * np.sin(AA * 2.3 + 2) + .003 * np.sin(AA * 4.1)
f = SS * (2.7 + .5 * np.sin(AA * 1.1)) + .33 * AA + .45 * np.sin(AA * .9 + .6) + .24 * np.sin(AA * 2.2 + 1.7) + .08 * np.sin(AA * 5.3); pl = np.abs(np.sin(math.pi * f)) ** .75; am = (.0056 + .0026 * np.sin(AA * 1.7 + 2 + SS * 2) + .0016 * np.sin(AA * 3.9 + SS * 5)) * (1 + .3 * np.sin(np.floor(f) * 2.4))
prof = np.sin(math.pi * np.clip(SS * .94 + .03, 0, 1)) ** .45; ep = .0065 + .0095 * lis(.55, 1.15, tr) + .004 * lis(1.3, 1.8, tr); lache = .0035 + .0050 * lis(.35, 1, SS) + .0040 * devant + .0035 * np.sin(AA * 1.4 + 2.2) + .0020 * np.sin(AA * 3.1); r = cou(AA, y) + lache + ep * (.55 + .45 * prof) + pl * am * prof + .0010 * np.sin(AA * 23 + SS * 9)
fin = lis(0, .05, tr) * lis(tours, tours - .05, tr); r = cou(AA, y) + .002 + (r - cou(AA, y) - .002) * (.25 + .75 * fin)
si = np.linspace(1, 0, NI + 2)[1:-1]; AI, SI = np.meshgrid(a, si, indexing='ij'); ti = (AI - a[0]) / (2 * math.pi); yi = np.interp(AI.ravel(), a, y[:, 0]).reshape(AI.shape) * (1 - SI) + np.interp(AI.ravel(), a, y[:, -1]).reshape(AI.shape) * SI; ri = cou(AI, yi) + .0015 + .0065 * lis(.55, 1.15, ti) * 1.0
YY, RR, AT = np.c_[y, yi], np.c_[r, ri], np.c_[AA, AI]; M = NS + NI; tour = np.stack([C[0] + np.sin(AT) * RR, YY, C[1] + np.cos(AT) * RR], 2)
vt = np.c_[SS * .16, np.repeat(np.array([[.16 - .02 * k for k in range(1, NI + 1)]]), NA, 0)]; ut = np.repeat((a * .085)[:, None], M, 1)
Ft = np.array([(i * M + j, (i + 1) * M + j, (i + 1) * M + (j + 1) % M, i * M + (j + 1) % M) for i in range(NA - 1) for j in range(M)])
# 2. les pans : deux bandes froncées qui descendent de chaque côté du cou, se croisent et passent sous la veste
gx, gy = np.linspace(-.13, .13, 131), np.linspace(1.24, 1.52, 141); DX = gx[1] - gx[0]
def nappe(arb, z0, sens): return np.array([[(lambda g: g[0][2] if g[0] else np.nan)(arb.ray_cast(Vector((x, v, z0)), Vector((0, 0, sens)))) for x in gx] for v in gy])
Z = nappe(DESSOUS, .60, -1); Z = np.where(np.isfinite(Z), Z, .02)
def autour(M, f, k):   # le plus haut (ou le plus bas) à k points à la ronde
    for _ in range(k): q = np.pad(M, 1, mode='edge'); M = f.reduce([q[1:-1, 1:-1], q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]])
    return M
Z = np.maximum(Z, autour(autour(Z, np.maximum, 6), np.minimum, 6))   # la fente du boutonnage n'est pas un trou
# ce que la veste laisse de place : sa face intérieure, et la pente douce pour y entrer
L = np.array([[(lambda g: g[0][2] if g[0] else np.nan)(VESTE.ray_cast(Vector((x, v, Z[i, j] - .001)), Vector((0, 0, 1)))) for j, x in enumerate(gx)] for i, v in enumerate(gy)]); L = np.where(np.isfinite(L), np.maximum(L - .0020 - Z, .0004), 9.); SOUS = np.where(L < 9, 9., 0.)   # la place, au-dessus de la chemise ; et de combien on est sous la veste
for _ in range(30): q = np.pad(SOUS, 1, mode='edge'); SOUS = np.minimum(SOUS, np.minimum.reduce([q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]]) + DX)
for _ in range(60):
    q = L.copy()
    for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): q = np.minimum(q, np.roll(L, d, (0, 1)) + DX * .75)
    for d in ((1, 1), (1, -1), (-1, 1), (-1, -1)): q = np.minimum(q, np.roll(L, d, (0, 1)) + DX * 1.06)
    L = np.minimum(q, L)
L = L + Z
G = Z.copy()   # le tissu passe au-dessus des creux
flou = lambda M, n: M if n == 0 else flou((np.pad(M, 1, mode='edge')[:-2, 1:-1] + np.pad(M, 1, mode='edge')[2:, 1:-1] + np.pad(M, 1, mode='edge')[1:-1, :-2] + np.pad(M, 1, mode='edge')[1:-1, 2:]) / 4, n - 1)
for _ in range(60): G = np.maximum(Z, flou(G, 1))
G = flou(G, 14); G += np.clip(flou(np.maximum(Z - G, 0), 3) * 1.5, 0, .004)
def lire(N, x, y): i = np.clip((y - gy[0]) / (gy[1] - gy[0]), 0, 139.999); j = np.clip((x - gx[0]) / DX, 0, 129.999); i0, j0 = i.astype(int), j.astype(int); u, v = i - i0, j - j0; return (N[i0, j0] * (1 - v) + N[i0, j0 + 1] * v) * (1 - u) + (N[i0 + 1, j0] * (1 - v) + N[i0 + 1, j0 + 1] * v) * u
grille = lambda R_, C_: np.array([(i * C_ + j, i * C_ + j + 1, (i + 1) * C_ + j + 1, (i + 1) * C_ + j) for i in range(R_ - 1) for j in range(C_ - 1)])
NT, NW = 52, 40; t = np.linspace(0, 1, NT); w = np.linspace(-1, 1, NW); pans = []; dessus = G + 0.
for q, (sg, k0) in enumerate(((-1, .4), (1, 2.1))):   # d'abord celui de dessous
    cx = np.interp(t, [0, .25, .52, .78, 1], [.054, .038, .006, -.036, -.082]) * sg; cy = np.interp(t, [0, .25, .52, .78, 1], [1.494, 1.452, 1.405, 1.362, 1.326]); P = np.stack([cx, cy], 1)
    for _ in range(6): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    tg = un(np.gradient(P, axis=0)); no = np.stack([-tg[:, 1], tg[:, 0]], 1) * -sg; la = np.interp(t, [0, .3, .6, 1], [.034, .046, .053, .050]); TT, WW = np.meshgrid(t, w, indexing='ij')   # no : vers le bord qui se voit
    bord = .004 * np.sin(TT * 9 + k0) + .003 * np.sin(TT * 17 + k0 * 2); x = P[:, None, 0] + no[:, None, 0] * (WW * la[:, None] + bord * lis(.3, 1, WW)); v = P[:, None, 1] + no[:, None, 1] * (WW * la[:, None] + bord * lis(.3, 1, WW))
    f = (WW * .5 + .5) * 3.4 + .42 * np.sin(TT * 2.6 + k0) + .16 * np.sin(TT * 6 + k0 * 2); pl = np.abs(np.sin(math.pi * f)) ** .85; am = (.0078 - .0040 * lis(.45, 1, TT)) * (1 + .35 * np.sin(TT * 4 + WW * 2.4 + k0)); e = np.sqrt(np.clip(1 - np.abs(WW) ** 7, 0, 1)); z = lire(dessus, x, v) + .0006 + (.0034 + pl * am) * e - .007 * lis(1.446, 1.468, v)
    z = np.maximum(np.minimum(z, lire(L, x, v)), lire(Z, x, v) + .0003); pans.append((np.stack([x, v, z], 2), np.stack([TT * .24, WW * .07], 2)))
    if q == 0:   # ce que voit le second pan : le premier, lissé
        g_ = grille(NT, NW); P1 = nappe(arbre(pans[0][0].reshape(-1, 3), np.concatenate([g_[:, [0, 1, 2]], g_[:, [0, 2, 3]]])), .60, -1); dessus = np.maximum(G, np.where(np.isfinite(P1), P1, G)); dessus = np.maximum(flou(dessus, 5), dessus - .0015)
V = [tour.reshape(-1, 3)]; Q = [Ft]; U = [np.stack([ut, vt], 2).reshape(-1, 2)]; base = len(V[0])
for P, uv in pans: V.append(P.reshape(-1, 3)); U.append(uv.reshape(-1, 2)); Q.append(grille(NT, NW) + base); base += NT * NW
V, U, Q = np.concatenate(V), np.concatenate(U), np.concatenate(Q); Q = Q[(Q < len(tour.reshape(-1, 3))).all(1) | (lire(SOUS, V[Q][:, :, 0], V[Q][:, :, 1]).min(1) < .022)]; F = np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
nt = tour.size // 3; garde = np.unique(F); rang = np.full(len(V), -1); rang[garde] = np.arange(len(garde)); fins = [int((garde < nt + q * NT * NW).sum()) for q in range(3)]; V, U, F = V[garde], U[garde], rang[F]   # les points des bouts coupés s'en vont
def normales(V, F): n_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, k], n_) for k in range(3)]; return un(N)
N = normales(V, F); dehors = V - np.array([C[0], 0, C[1]]); dehors[:, 1] = 0; ext = np.tile(np.r_[np.ones(NS, bool), np.zeros(NI, bool)], NA)
if (N[:nt][ext] * dehors[:nt][ext]).sum(1).mean() < 0: k = (F < nt).all(1); F[k] = F[k][:, ::-1]
for a_, b_ in zip(fins, fins[1:]): k = ((F >= a_) & (F < b_)).all(1); F[k] = F[k] if N[a_:b_, 2].mean() > 0 else F[k][:, ::-1]
N = normales(V, F)
# 3. l'ombre des plis : ce qu'un point voit du ciel, veste et cou compris
tout = arbre(np.concatenate([V, H, vi, pe]), np.concatenate([F, FH + len(V), fv + len(V) + len(H), fp + len(V) + len(H) + len(vi)])); i = np.arange(72) + .5; fi = np.arccos(1 - i / 72); th = math.pi * (1 + 5 ** .5) * i; dirs = np.stack([np.cos(th) * np.sin(fi), np.sin(th) * np.sin(fi), np.cos(fi)], 1); ao = np.zeros(len(V))
for k in range(len(V)):
    z_ = N[k]; x_ = un(np.cross(z_, [.3, .9, .2])); y_ = np.cross(z_, x_); o = Vector(V[k] + z_ * .0012); ao[k] = np.mean([(lambda g: 1. if g[0] is None else min(1., g[3] / .055) ** .8)(tout.ray_cast(o, Vector(x_ * d[0] + y_ * d[1] + z_ * d[2]), .055)) for d in dirs])
E_ = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]
for _ in range(2): s_ = np.zeros(len(V)); c_ = np.zeros(len(V)); np.add.at(s_, E_[:, 0], ao[E_[:, 1]]); np.add.at(c_, E_[:, 0], 1); ao = .5 * ao + .5 * s_ / np.maximum(c_, 1)
# 4. chaque point bouge comme l'écharpe d'avant à cet endroit ; les pans, comme ce qu'ils couvrent
NJ = 32
def dense(P): a = {k: vue(P['attributes'][k]) for k in ('_SI', '_SW')}; w = np.zeros((len(a['_SI']), NJ)); [np.add.at(w, (np.arange(len(w)), a['_SI'][:, k]), a['_SW'][:, k] / 255.) for k in range(4)]; return w / w.sum(1, keepdims=True)
def pris(X, w, q, k=14): d = ((X[None] - q[:, None]) ** 2).sum(2); i = np.argpartition(d, k, 1)[:, :k]; e = 1 / (np.take_along_axis(d, i, 1) + 2e-5); return (w[i] * e[:, :, None]).sum(1) / e.sum(1)[:, None]
avant = dense(p); an_ = np.arange(len(X0)) < len(X0) - 126; wh = dense(ph); hz = np.abs(H[:, 0]) < .16; W = np.concatenate([pris(X0[an_], avant[an_], V[:nt]), pris(H[hz], wh[hz], V[nt:])])
for _ in range(30): s_ = np.zeros_like(W); c_ = np.zeros(len(V)); np.add.at(s_, E_[:, 0], W[E_[:, 1]]); np.add.at(c_, E_[:, 0], 1); W = .4 * W + .6 * s_ / np.maximum(c_, 1)[:, None]; W[c_ == 0] = np.eye(NJ)[2]
I_ = np.argsort(-W, 1)[:, :4]; W = np.take_along_axis(W, I_, 1); W = W / W.sum(1, keepdims=True); W = np.round(W * 255); W[:, 0] += 255 - W.sum(1)
mm = lambda q: np.round(1000 * q).astype(int).tolist(); print('place sous la veste, au bord du V (mm) :', [mm((L[i] - Z[i])[35:96:5]) for i in range(35, 115, 12)]); print('ombre %.2f..%.2f' % (ao.min(), ao.max()), 'points', len(V), 'triangles', len(F))
neuf = {'POSITION': np.clip(np.round((V - (V.max(0) + V.min(0)) / 2) / ((V.max(0) - V.min(0)).max() / 2) * 32767), -32767, 32767).astype('i2'), 'NORMAL': np.round(N * 127).astype('i1'), 'COLOR_0': np.stack([np.round(255 * np.clip(ao, 0, 1)), np.full(len(V), 128), np.zeros(len(V)), np.full(len(V), 255)], 1).astype('u1'), '_SI': I_.astype('u1'), '_SW': W.astype('u1')}
no = [q for q in J['nodes'] if q.get('mesh') is not None and J['meshes'][q['mesh']]['name'] == 'Weygand_foulard'][0]; e_ = float((V.max(0) - V.min(0)).max() / 2); no['scale'] = [e_] * 3; no['translation'] = ((V.max(0) + V.min(0)) / 2).tolist()
def met(k, a, pas=None):   # une vue neuve à la fin du fichier
    while len(B) % 4: B.append(0)
    x = J['accessors'][k]; c = K[x['type']]; t = '<' + T[x['componentType']]; a = a.astype(t); l = a.itemsize * c; pas = (l + 3) // 4 * 4 if pas is None else pas; r = np.zeros((len(a), pas), 'u1'); r[:, :l] = np.frombuffer(a.tobytes(), 'u1').reshape(len(a), l); v = {'buffer': 0, 'byteOffset': len(B), 'byteLength': r.nbytes, 'target': 34963 if x['type'] == 'SCALAR' else 34962}
    if x['type'] != 'SCALAR': v['byteStride'] = pas
    B.extend(r.tobytes()); J['bufferViews'].append(v); x.update({'bufferView': len(J['bufferViews']) - 1, 'count': len(a)}); x.pop('byteOffset', None)
    if 'min' in x: x['min'], x['max'] = a.min(0).tolist(), a.max(0).tolist()
for k, v in neuf.items(): met(p['attributes'][k], v)
J['accessors'].append({'componentType': 5126, 'type': 'VEC2', 'count': len(V)}); p['attributes']['TEXCOORD_0'] = len(J['accessors']) - 1; met(len(J['accessors']) - 1, U)   # en mètres : le long, en travers
met(p['indices'], F.reshape(-1, 1), np.dtype(T[J['accessors'][p['indices']]['componentType']]).itemsize)
while len(B) % 4: B.append(0)
J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); open(sys.argv[1], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
