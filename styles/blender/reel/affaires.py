# affaires.py <hommes_jeu.glb> <affaires.glb> : deux des cinq choses qu'on emporte dans la musette, vues de près sur leur chaise et devant la porte.
#  - le chandail plié : trois épaisseurs de grosse maille, le pli rond devant, le col à côtes posé dessus. La forme est une distance (des coussins qui se fondent l'un dans l'autre), maillée puis allégée ; elle donne aussi l'ombre des creux.
#  - un soulier : un des brodequins des hommes, seul et vide, avec une doublure et une semelle intérieure (le second est son reflet).
# COLOR_0 : rouge, l'ombre des creux ; vert et bleu, ce que lit la matière (pour le soulier, les mêmes que sur les hommes ; pour le chandail, bleu à 128 = les côtes). TEXCOORD_0 : des mètres de tricot, qui tournent avec les plis.
import sys, json, struct, numpy as np, bpy, bmesh
rng = np.random.default_rng(43)
def lisse(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Bruit:   # un bruit doux à trois dimensions
    def __init__(s, n=16): s.n = n; s.g = rng.uniform(-1, 1, (n, n, n))
    def __call__(s, x, y, z):
        i, j, k = (np.floor(q).astype(int) for q in (x, y, z)); u, v, w = (lisse(0, 1, q - np.floor(q)) for q in (x, y, z)); g = lambda a, b, c: s.g[(i + a) % s.n, (j + b) % s.n, (k + c) % s.n]
        return (((g(0, 0, 0) * (1 - u) + g(1, 0, 0) * u) * (1 - v) + (g(0, 1, 0) * (1 - u) + g(1, 1, 0) * u) * v) * (1 - w) + ((g(0, 0, 1) * (1 - u) + g(1, 0, 1) * u) * (1 - v) + (g(0, 1, 1) * (1 - u) + g(1, 1, 1) * u) * v) * w)
B1, B2 = Bruit(), Bruit()
def coussin(x, y, z, c, h, r): q = [np.abs(a - b) - (e - r) for a, b, e in zip((x, y, z), c, h)]; return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def fond(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)   # deux formes qui se touchent, sans arête
COL = (0., -.079, .080, .040)   # l'encolure : milieu (x, z), demi-largeur, demi-profondeur ; elle touche le bord des épaules, au fond
def tricot(x, y, z):
    """(distance au chandail, distance aux côtes : le col et les poignets)"""
    e = lisse(0, .06, y); bx, bz = np.abs(x) / .165, np.abs(z) / .135; y = y + e * (.012 * np.clip((bx ** 4 + bz ** 4) ** .25, 0, 1.2) ** 5 + .0050 * B1(x * 12 + 3, y * 0, z * 14) + .0016 * B2(x * 30, y * 0 + 5, z * 26))   # le tout s'affaisse vers les bords
    x = x * (1 + .035 * lisse(-.12, .14, z)) + .005 * B1(x * 0 + 7, y * 30, z * 11); z = z + .005 * B1(x * 11, y * 30, z * 0 + 2)
    def f(c, h, r, creux, coin=.030):   # un coussin aux coins ronds ; chaque épaisseur est double : un sillon court au milieu de sa tranche
        qx, qz, qy = np.abs(x - c[0]) - (h[0] - coin), np.abs(z - c[2]) - (h[2] - coin), np.abs(y - c[1]) - (h[1] - r); p = np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qz, 0) ** 2) + np.minimum(np.maximum(qx, qz), 0) - coin + r; return np.sqrt(np.maximum(p, 0) ** 2 + np.maximum(qy, 0) ** 2) + np.minimum(np.maximum(p, qy), 0) - r + .0028 * np.exp(-((y - c[1]) / .0030) ** 2) * creux
    dos = 1 - lisse(.080, .110, z); d = fond(f((0, .0140, 0), (.164, .0142, .131), .0138, dos), f((.004, .0400, .001), (.159, .0140, .129), .0136, dos), .003)
    pli = f((0, .0270, .078), (.1625, .0272, .058), .0262, 0) + .0014 * np.abs(B2(x * 40, y * 9, z * 9 + 4)) * lisse(.09, .13, z); d = fond(d, pli, .006)
    haut = .0790; d = fond(d, f((-.003, .0655, -.003), (.157, .0140, .128), .0136, 1.), .003)
    p = 1e9 * np.ones_like(d); m = p.copy()
    for s, dx, zb in ((1, 0., .098), (-1, .004, .088)):   # les manches, rabattues bien droit de chaque côté, et leur poignet serré
        u = x * s - .1085 - dx; w = .0395 - .0060 * lisse(-.06, zb - .05, z) - .0040 * lisse(zb - .058, zb - .040, z) + .0022 * B1(z * 26 + 4 * s, z * 0 + 2, z * 0 + 5) + .10 * np.maximum(0, -.05 - z) * .5; q = np.sqrt(np.maximum(np.abs(u) - w + .009, 0) ** 2 + np.maximum(np.abs(y - haut - .0045) - .0010, 0) ** 2) + np.minimum(np.maximum(np.abs(u) - w + .009, np.abs(y - haut - .0045) - .0010), 0) - .009 + .0022 * np.abs(B2(u * 26 + 9 * s, z * 30, y * 0 + 3)) * (1 - lisse(zb - .060, zb - .030, z))
        bout = np.maximum(z - zb, -.118 - z); q = np.where(bout > -.008, np.sqrt(np.maximum(q + .008, 0) ** 2 + np.maximum(bout + .008, 0) ** 2) - .008, q); p = np.minimum(p, q); m = np.minimum(m, np.where(z > zb - .046, q, 1e9))
    d = fond(d, p, .0022)
    a, b = (x - COL[0]) / COL[2], (z - COL[1]) / COL[3]; r = np.sqrt(a * a + b * b) + 1e-9; g = np.sqrt((a / COL[2]) ** 2 + (b / COL[3]) ** 2) + 1e-9; ec = (r - 1) * r / g   # distance à l'ellipse, au premier ordre
    d = np.maximum(d, -np.maximum(ec + .004, haut - .0080 - y)); yb = haut + .0040 + .0018 * lisse(.2, -1, b)   # l'encolure : on voit le dos du chandail, plus bas ; derrière, le col remonte à peine
    q = np.stack([np.abs(ec - .0030) / .0165, np.abs(y - yb - .0010 * np.cos(np.clip(ec / .0165, -1.5, 1.5))) / .0040]); col = ((q ** 3.4).sum(0) ** (1 / 3.4) - 1) * .0038; return fond(d, col, .0014), np.minimum(col, m)
def filet(f, pas, bas):   # la surface où f s'annule : un point par case traversée, un carré par arête coupée
    s = f < 0; n = np.array(f.shape) - 1; co = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; v = lambda t, c: t[c[0]:c[0] + n[0], c[1]:c[1] + n[1], c[2]:c[2] + n[2]]; tot = sum(v(s, c).astype(int) for c in co); cel = (tot > 0) & (tot < 8); P = np.zeros((*n, 3)); N = np.zeros(n)
    for i, a in enumerate(co):
        for b in co[i + 1:]:
            if sum(abs(p - q) for p, q in zip(a, b)) != 1: continue
            fa, fb = v(f, a), v(f, b); x = (fa < 0) != (fb < 0); t = np.where(x, fa / np.where(fa == fb, 1, fa - fb), 0)
            for k in range(3): P[..., k] += x * (a[k] + t * (b[k] - a[k]))
            N += x
    num = -np.ones(n, int); num[cel] = np.arange(cel.sum()); I = np.argwhere(cel); V = (I + P[cel] / N[cel][:, None]) * pas + bas; F = []
    for ax in range(3):
        u, w = [k for k in range(3) if k != ax]; a = np.take(s, range(n[ax]), ax); b = np.take(s, range(1, n[ax] + 1), ax); E = np.argwhere(a != b); E = E[(E[:, u] > 0) & (E[:, w] > 0) & (E[:, u] < n[u]) & (E[:, w] < n[w])]
        d = np.zeros(3, int); du, dw = d.copy(), d.copy(); du[u] = 1; dw[w] = 1; q = np.stack([num[tuple((E - o).T)] for o in (d, du, du + dw, dw)], 1); inv = a[tuple(E.T)] ^ (ax == 1); q[inv] = q[inv][:, ::-1]; F.append(q)
    return V, np.concatenate(F)
def grad(f, X, e=.0012): G = np.stack([f(*(X + e * d).T) - f(*(X - e * d).T) for d in np.eye(3)], 1); return G / (np.linalg.norm(G, axis=1, keepdims=True) + 1e-12)
def allege(V, F, part):
    m = bpy.data.meshes.new('a'); m.from_pydata(V.tolist(), [], F.tolist()); o = bpy.data.objects.new('a', m); bpy.context.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = part; g = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); b = bmesh.new(); b.from_mesh(g); bmesh.ops.triangulate(b, faces=b.faces); b.verts.index_update(); r = np.array([v.co[:] for v in b.verts]), np.array([[v.index for v in f.verts] for f in b.faces]); b.free(); return r
S = {}
# ---------- le chandail
pas, bas = .003, np.array([-.183, -.012, -.177]); n = np.ceil((np.array([.183, .114, .156]) - bas) / pas).astype(int) + 1; X, Y, Z = np.meshgrid(*[bas[k] + pas * np.arange(n[k]) for k in range(3)], indexing='ij'); D, _ = tricot(X, Y, Z); V, F = filet(D, pas, bas); V, F = allege(V, F, .20); f = lambda x, y, z: tricot(x, y, z)[0]
for _ in range(3): V = V - grad(f, V) * f(*V.T)[:, None]   # chaque point revient sur la surface
N = grad(f, V); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); g = (c * N[F].mean(1)).sum(1) < 0; F[g] = F[g][:, ::-1]
ao = np.ones(len(V))
for h, w in ((.004, .30), (.009, .26), (.018, .22), (.035, .16)): ao -= w * np.clip(1 - f(*(V + N * h).T) / h, 0, 1)
x, y, z = V.T; u = x + np.sign(x) * lisse(.120, .158, np.abs(x)) * (.10 - y); v = z + np.sign(z) * lisse(.095, .128, np.abs(z)) * (.10 - y); UV = np.stack([u, v], 1); cot = tricot(x, y, z)[1] < .0009; an = np.arctan2((z - COL[1]) / COL[3], (x - COL[0]) / COL[2]); rond = cot & (z < COL[1] + COL[3] + .025) & (np.abs(x) < .1); UV[rond] = np.stack([an * .066, y], 1)[rond]
S['chandail'] = (V, N, F, UV, np.stack([np.clip(ao, 0, 1), np.full(len(V), .5), np.where(cot, .5, 0)], 1)); print('chandail', len(V), 'points', len(F), 'triangles ; ombre', ao.min().round(2), ao.mean().round(2), '; côtes', int(cot.sum()))
# ---------- le soulier
b = open(sys.argv[1], 'rb').read(); m = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + m]); O = 28 + m; T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def vue(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype('<' + T[a['componentType']]); k = K[a['type']]; r = np.ndarray((a['count'], k), t, b, O + v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * k, t.itemsize)).astype(float); return r / {'i1': 127, 'u1': 255, 'i2': 32767, 'u2': 65535}.get(T[a['componentType']], 1) if a.get('normalized') else r
i = [k for k, q in enumerate(J['meshes']) if q['name'] == 'Weygand_cuir'][0]; p = J['meshes'][i]['primitives'][0]; q = [q for q in J['nodes'] if q.get('mesh') == i][0]; V = vue(p['attributes']['POSITION']) * np.array(q.get('scale', [1, 1, 1])) + np.array(q.get('translation', [0, 0, 0])); N, C, F = vue(p['attributes']['NORMAL'])[:, :3], vue(p['attributes']['COLOR_0'])[:, :3], vue(p['indices']).reshape(-1, 3).astype(int)
F = F[(V[F][:, :, 1].max(1) < .24) & (V[F][:, :, 0].min(1) > 0)]; k, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); V, N, C = V[k], N[k], C[k]
s = V[C[:, 2] > .8]; s = s - s.mean(0); w = np.linalg.svd(s[:, [0, 2]] - s[:, [0, 2]].mean(0), full_matrices=False)[2][0]; w = w * np.sign(w[1]); R = np.array([[w[1], 0, -w[0]], [0, 1, 0], [w[0], 0, w[1]]]); V, N = V @ R.T, N @ R.T; V[:, 0] -= (V[:, 0].min() + V[:, 0].max()) / 2; V[:, 2] -= (V[:, 2].min() + V[:, 2].max()) / 2   # la pointe droit devant, le milieu à zéro
tt = np.clip((V[:, 2] - .088) / .062, 0, .995); V[:, 0] *= np.minimum(1.75, np.sqrt((1 + tt) / (1 - tt)))   # un bout rond, comme sur les brodequins d'avant-guerre
print('soulier', len(V), 'points, de', V.min(0).round(3), 'à', V.max(0).round(3))
_, g = np.unique(V.round(5), axis=0, return_inverse=True); g = g.ravel(); t = g[F]; e, c = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0, return_counts=True); W = np.zeros((g.max() + 1, 3)); W[g] = V; r = np.unique(e[c == 1]); print('  bord', len(r), 'points, hauteur', W[r][:, 1].min().round(3), W[r][:, 1].max().round(3), 'largeur', np.ptp(W[r][:, 0]).round(3), 'longueur', np.ptp(W[r][:, 2]).round(3), 'milieu z', W[r][:, 2].mean().round(3))
me = bpy.data.meshes.new('s'); me.from_pydata(W.tolist(), [], t.tolist()); co = me.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); co.data.foreach_set('color', np.c_[C[F.ravel()], np.ones(F.size)].ravel().astype('f4')); ob = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(ob); mo = ob.modifiers.new('s', 'SUBSURF'); mo.levels = 1   # vu de près, il lui faut des courbes : chaque face est coupée en trois et adoucie
g2 = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); g2.calc_loop_triangles(); P = np.array([v.co[:] for v in g2.vertices]); L = np.array([q.loops[:] for q in g2.loop_triangles]); ve = np.array([q.vertex_index for q in g2.loops]); cc = np.array([q.color[:3] for q in g2.color_attributes['c'].data]); nn = np.array([q.vector[:] for q in g2.vertex_normals]); cle, F = np.unique(np.c_[ve, np.round(cc * 255)][L.ravel()].astype(int), axis=0, return_inverse=True); F = F.reshape(-1, 3); V, N, C = P[cle[:, 0]], nn[cle[:, 0]], cle[:, 1:] / 255.
k = np.abs(W[r][:, 1].mean() - V[:, 1]) < .004; print('  adouci', len(V), 'points, bord à', V[k][:, 1].max().round(3)); S['soulier'] = (V, N, F, np.zeros((len(V), 2)), C); o = W[r]
# ---------- la doublure : des anneaux qui descendent du bord vers l'intérieur, le cuir retourné, puis la semelle
m0 = o.mean(0); an = np.arctan2(o[:, 2] - m0[2], o[:, 0] - m0[0]); o = o[np.argsort(an)]; n = len(o); an = np.sort(an)
A = [m0 + (o - m0) * [a, 1, b] + [0, y, z] for a, b, y, z in ((1, 1, 0, 0), (.92, .95, .0014, 0), (.86, .90, -.004, 0), (.80, .84, -.022, .001), (.72, .78, -.045, .003), (.66, .74, -.075, .006), (.60, .70, -.100, .010), (.35, .45, -.108, .012), (.001, .001, -.108, .012))]; V2 = np.concatenate(A); F2 = np.array([[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(A) - 1) for j in range(n)]); F2 = np.concatenate([F2[:, [0, 1, 2]], F2[:, [0, 2, 3]]]); N2 = np.zeros_like(V2); c = np.cross(V2[F2[:, 1]] - V2[F2[:, 0]], V2[F2[:, 2]] - V2[F2[:, 0]]); [np.add.at(N2, F2[:, k], c) for k in range(3)]
if N2[-1, 1] < 0: F2 = F2[:, ::-1]; N2 = -N2
N2 /= np.linalg.norm(N2, axis=1, keepdims=True) + 1e-12; S['doublure'] = (V2, N2, F2, V2[:, [0, 2]], np.stack([np.concatenate([np.full(n, k) for k in (.95, .88, .66, .40, .24, .15, .11, .10, .10)]), np.full(len(V2), .5), np.zeros(len(V2))], 1))
# ---------- le fichier
B, acc, vues, mes, no = bytearray(), [], [], [], []
def met(a, comp, typ, norm=False, cible=None, bornes=False):
    while len(B) % 4: B.append(0)
    vues.append({'buffer': 0, 'byteOffset': len(B), 'byteLength': a.nbytes, **({'target': cible} if cible else {})}); B.extend(a.tobytes()); d = {'bufferView': len(vues) - 1, 'componentType': comp, 'count': len(a), 'type': typ}
    if norm: d['normalized'] = True
    if bornes: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
    acc.append(d); return len(acc) - 1
for nom, (V, N, F, UV, C) in S.items():
    at = {'POSITION': met(V.astype('<f4'), 5126, 'VEC3', cible=34962, bornes=True), 'NORMAL': met(np.c_[np.round(N * 127), np.zeros(len(N))].astype('i1'), 5120, 'VEC4', True, 34962)}; acc[-1]['type'] = 'VEC3'; vues[-1]['byteStride'] = 4
    at['COLOR_0'] = met(np.c_[np.round(np.clip(C, 0, 1) * 255), np.full(len(C), 255)].astype('u1'), 5121, 'VEC4', True, 34962); at['TEXCOORD_0'] = met(UV.astype('<f4'), 5126, 'VEC2', cible=34962)
    mes.append({'name': nom, 'primitives': [{'attributes': at, 'indices': met(F.astype('<u2').ravel(), 5123, 'SCALAR', cible=34963)}]}); no.append({'mesh': len(mes) - 1, 'name': nom})
while len(B) % 4: B.append(0)
j = json.dumps({'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(no)))}], 'nodes': no, 'meshes': mes, 'accessors': acc, 'bufferViews': vues, 'buffers': [{'byteLength': len(B)}]}).encode(); j += b' ' * (-len(j) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B); print({k: len(v[0]) for k, v in S.items()}, len(B), 'octets')
