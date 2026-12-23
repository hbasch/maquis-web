"""Maillages du test réaliste : arbres.glb (sapin scanné allégé, sapin de lisière, jeune sapin) et objets.glb (objets Poly Haven, CC0, décimés).
Usage : python3 objets.py <dossier zuujis-cc0> <travail> <assets/reel>"""
import bpy, sys, os, json, math, glob, numpy as np
ZU, W, OUT = sys.argv[-3:]; FIR = f'{ZU}/polyhaven-models-nature-2/fir_tree_01/1k'
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
g = json.load(open(f'{FIR}/fir_tree_01_1k.gltf')); buf = [np.memmap(f'{FIR}/{b["uri"]}', np.uint8, mode='r') for b in g['buffers']]
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = {'SCALAR':1, 'VEC2':2, 'VEC3':3}[a['type']]; t = {5126:np.float32, 5125:np.uint32, 5123:np.uint16}[a['componentType']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(buf[v['buffer']][o:o + a['count'] * n * t().itemsize].tobytes(), t).reshape(-1, n)
Z = lambda P: np.c_[P[:, 0], -P[:, 2], P[:, 1]]   # glTF (Y en haut) vers Blender
def objet(nom, V, F, UV, mat, col=None, N=None):
    me = bpy.data.meshes.new(nom); me.from_pydata(np.asarray(V).tolist(), [], np.asarray(F).tolist()); uv = me.uv_layers.new(name='UVMap'); F = np.asarray(F); uv.data.foreach_set('uv', np.asarray(UV)[F.ravel()].astype('f4').ravel()); me.polygons.foreach_set('use_smooth', [True] * len(F))
    if col is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(V))].astype('f4').ravel())
    if N is not None: me.normals_split_custom_set_from_vertices(np.asarray(N).tolist())
    m = bpy.data.materials.get(mat) or bpy.data.materials.new(mat); me.materials.append(m); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o
def decime(o, cible):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > cible: bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = cible / n; bpy.ops.object.modifier_apply(modifier='d')
    print(o.name, n, '->', sum(len(p.vertices) - 2 for p in o.data.polygons), flush=True); return o
# ---------- cartes de rameaux
CEL = [(0, .5, .5, .5), (.5, .5, .5, .5), (0, 0, 1, .5)]   # coin bas gauche et taille dans l'atlas (v vers le haut)
import cv2
def relief(f): i = bpy.data.images.load(f'{W}/{f}dp.exr'); a = np.array(i.pixels[:], 'f4').reshape(i.size[1], i.size[0], 4); al = a[..., 3]; z = np.where(al > .01, a[..., 2] / np.maximum(al, .01), 0) * 2 - 1; s = 40; k = cv2.GaussianBlur((al > .5).astype('f4'), (0, 0), s); return cv2.GaussianBlur(z * (al > .5).astype('f4'), (0, 0), s) / np.maximum(k, .02)
REL = [relief(f) for f in range(3)]; ps = np.load(f'{W}/poses.npz'); br = np.load(f'{W}/branche.npz'); EXT = [ps['ext'][0], ps['ext'][1], (br['lo'], br['hi'])]
class Cartes:
    def __init__(s): s.V, s.F, s.U, s.C, s.N, s.n = [], [], [], [], [], 0
    def pose(s, f, fn, ax, H, var, nx=2, ny=2, vent=1.):
        """fn : local (longueur, largeur, épaisseur) vers Blender ; ax : (point de l'axe à cette hauteur, rayon du houppier)"""
        lo, hi = EXT[f]; ce = (lo + hi) / 2; u, v = [q.ravel() for q in np.meshgrid(np.linspace(0, 1, nx + 1), np.linspace(0, 1, ny + 1))]; h, w = REL[f].shape; z = REL[f][(v * (h - 1)).astype(int), (u * (w - 1)).astype(int)]
        L = np.c_[ce[0] + (u - .5) * (hi - lo)[0] * 1.02, ce[1] + (v - .5) * (hi - lo)[1] * 1.02, z]; V = fn(L); nz = fn(L + [0, 0, .05]) - V; nz /= np.linalg.norm(nz, axis=1)[:, None] + 1e-9
        F = np.array([(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)])
        if nz[:, 2].mean() < 0: F = F[:, ::-1]; nz = -nz   # la face neige regarde le ciel
        a, R = ax; d = V - a; d[:, 2] *= .35; r = np.linalg.norm(d, axis=1); out = d / (r[:, None] + 1e-6); N = out * .75 + nz * .45 + [0, 0, .45]; N /= np.linalg.norm(N, axis=1)[:, None]
        ao = np.clip(.38 + .62 * (r / max(R, .1)) ** 1.1 , 0, 1); x, y, sx, sy = CEL[f]; s.V.append(V); s.F.append(F + s.n); s.U.append(np.c_[x + u * sx, y + v * sy]); s.C.append(np.c_[ao, np.full(len(V), var), np.clip(r / max(R, .1), 0, 1) * vent]); s.N.append(N); s.n += len(V)
    def objet(s, nom): return objet(nom, np.vstack(s.V), np.vstack(s.F), np.vstack(s.U), 'rameaux', np.vstack(s.C), np.vstack(s.N))
def tube(pts, r, k, U0=0., col=(1, .5, 0), vs=1.):
    pts = np.asarray(pts, float); n = len(pts); V, U, F = [], [], []
    for i in range(n):
        t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t) + 1e-9; a = np.cross(t, [.31, .95, .02]); a /= np.linalg.norm(a) + 1e-9; b = np.cross(t, a)
        for j in range(k + 1): q = 2 * math.pi * j / k; V.append(pts[i] + (a * math.cos(q) + b * math.sin(q)) * r[i]); U.append((j / k + U0, i / (n - 1) * vs))
    F = [(i * (k + 1) + j, i * (k + 1) + j + 1, (i + 1) * (k + 1) + j + 1, (i + 1) * (k + 1) + j) for i in range(n - 1) for j in range(k)]; return np.array(V), np.array(F), np.array(U)
rng = np.random.default_rng(5)
# ---------- grand sapin : le scan
P = Z(ps['c']); TR = Z(acc(next(p for p in g['meshes'][0]['primitives'] if 'trunk' in g['materials'][p['material']]['name'])['attributes']['POSITION'])); H = P[:, 2].max()
bande = np.linspace(P[:, 2].min(), H, 14); ray = np.array([np.percentile(np.hypot(*(P[(P[:, 2] >= a) & (P[:, 2] <= b)][:, :2] - 0).T), 92) if ((P[:, 2] >= a) & (P[:, 2] <= b)).sum() > 3 else .5 for a, b in zip(bande[:-1], bande[1:])]); haut = (bande[:-1] + bande[1:]) / 2
c = Cartes(); ORD = np.argsort(P[:, 2])
for i in ORD:
    M, m = ps['M'][i], ps['c'][i]; fn = lambda L: Z(L @ M + m); z = P[i, 2]; c.pose(int(ps['f'][i]), fn, (np.array([0, 0, z]), float(np.interp(z, haut, ray)) + .25), H, rng.random())
c.objet('grand_rameaux'); print('grand', len(np.vstack(c.F)) * 2, 'H', H)
for p in g['meshes'][0]['primitives']:
    n = g['materials'][p['material']]['name'].replace('fir_tree_01_', '')
    if n == 'twig': continue
    V, U, F = Z(acc(p['attributes']['POSITION'])), acc(p['attributes']['TEXCOORD_0']).copy(), acc(p['indices']).reshape(-1, 3)
    if n == 'bark': U = U * [1.2, .0999999] + [0, .9]
    o = objet('grand_' + n, V, F, U * [1, -1] + [0, 1], {'trunk_a':'tronc', 'bark':'branche', 'dead_branches':'morte'}[n], np.tile([1, .5, 0], (len(V), 1))); decime(o, {'trunk_a':2600, 'bark':2600, 'dead_branches':1500}[n])
# ---------- sapin de lisière et jeune sapin : branches jusqu'au sol, comme sur la photo de Gève
def lisiere(nom, H, R0, pas, per, r0, sd, z0):
    global rng; rng = np.random.default_rng(sd); c = Cartes(); T = [tube([[0, 0, -.3], [0, 0, H * .3], [.02, 0, H * .65], [0, .02, H]], [r0, r0 * .75, r0 * .4, .006], 7, vs=H * .5)]; z = z0; LB = EXT[2][1][0] - EXT[2][0][0]; WB = EXT[2][1][1] - EXT[2][0][1]
    while z < H - .12:
        f = z / H; L = R0 * (1 - f) ** .82 * (.8 + .2 * min(1, f * 6)) + .10; n = max(4, round(per * (1 - .35 * f))); a0 = rng.uniform(0, 6.28)
        for i in range(n):
            a = a0 + 2 * math.pi * i / n + rng.uniform(-.28, .28); l = L * rng.uniform(.78, 1.12); zz = z + rng.uniform(-.5, .5) * pas; mont = .55 * f ** 1.3 + rng.uniform(-.08, .08); chute = (.52 - .40 * f) * l; roul = rng.uniform(-.35, .35); d = np.array([math.cos(a), math.sin(a), 0]); s_ = np.array([-math.sin(a), math.cos(a), 0]); la = l * min(1, .62 / l + .34)
            def fn(Q, d=d, s_=s_, l=l, la=la, zz=zz, mont=mont, chute=chute, roul=roul):
                x = (Q[:, 0] - EXT[2][0][0]) / LB; y = Q[:, 1] / WB; return d * (x * l)[:, None] + s_ * (y * la * math.cos(roul))[:, None] + np.array([0, 0, 1.]) * (zz + mont * x * l - chute * x ** 2 + y * la * math.sin(roul) - abs(y) * la * .30 * x + Q[:, 2] * l / LB * .8)[:, None]
            c.pose(2, fn, (np.array([0, 0, zz]), L), H, rng.random(), 3, 2)
            if l > .5: T.append(tube([d * x * l * .7 + [0, 0, zz + mont * x * l * .7 - chute * (x * .7) ** 2 - .012] for x in (0, .5, 1)], [.011 + l * .006, .009, .003], 3, vs=l))
        z += pas * (1.2 - .5 * f)
    for a in (0, 2.1, 4.2): d = np.array([math.cos(a), math.sin(a), 0]); c.pose(0, lambda Q, d=d: np.array([0, 0, H - .1]) + d * (Q[:, 1] * .45)[:, None] + np.array([0, 0, 1.]) * ((Q[:, 0] + .4) * .55)[:, None], (np.array([0, 0, H]), .4), H, .5, 1, 1)
    c.objet(nom + '_rameaux'); n = 0; VV, FF, UU = [], [], []
    for V, F, U in T: VV.append(V); FF.append(F + n); UU.append(U); n += len(V)
    VV = np.vstack(VV); objet(nom + '_bois', VV, np.vstack(FF), np.vstack(UU), 'ecorce', np.tile([.6, .5, 0], (n, 1))); print(nom, len(np.vstack(c.F)) * 2, '+', len(np.vstack(FF)) * 2)
lisiere('lisiere', 9.5, 2.35, .36, 8, .13, 4, .55); lisiere('moyen', 5.2, 1.55, .30, 7, .075, 8, .3); lisiere('jeune', 1.9, .72, .19, 6, .028, 21, .12)
def exporter(nom, objs, **k):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.ops.export_scene.gltf(filepath=f'{OUT}/{nom}.glb', use_selection=True, export_yup=True, export_apply=True, export_animations=False, export_skins=False, export_morph=False, export_tangents=False, **k); print(nom, os.path.getsize(f'{OUT}/{nom}.glb') // 1024, 'Ko')
exporter('arbres', [o for o in bpy.data.objects], export_vertex_color='ACTIVE', export_all_vertex_colors=True)
# ---------- objets : (dossier, triangles, taille de texture)
[bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
LISTE = [('containers-and-storage/wine_barrel_01', 3400, 1024), ('containers-and-storage/wooden_bucket_01', 2400, 512), ('containers-and-storage/wooden_crate_01', 2600, 1024), ('furniture/wooden_stool_02', 2200, 512), ('lighting/Lantern_01', 7000, 512), ('nature-5/rock_moss_set_02', 5600, 1024), ('nature-5/tree_stump_02', 3000, 1024), ('nature/bark_debris_01', 640, 512), ('nature/dead_tree_trunk', 2600, 1024), ('nature/dry_branches_medium_01', 1500, 512), ('tools-and-equipment/handsaw_wood', 1200, 512), ('tools-and-equipment/wooden_axe_02', 2218, 1024)]
objs = []
for ch, tri, px in LISTE:
    d = f'{ZU}/polyhaven-models-{ch}/1k'; nom = ch.split('/')[1]; avant = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=glob.glob(d + '/*.gltf')[0]); neuf = [o for o in bpy.data.objects if o not in avant and o.type == 'MESH']; tot = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in neuf)
    for i, o in enumerate(neuf):
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); print(' ', o.name, [round(q, 2) for q in o.dimensions], [round(q, 2) for q in o.location]); o.name = f'{nom}_{i}' ; n = sum(len(p.vertices) - 2 for p in o.data.polygons); decime(o, max(60, int(tri * n / tot))); objs.append(o)
    for im in bpy.data.images:
        if im.size[0] > px and not im.get('fait'): im.scale(px, px)
        im['fait'] = 1
exporter('objets', objs, export_image_format='WEBP', export_image_quality=80)
