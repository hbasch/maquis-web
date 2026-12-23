"""Allège le sapin scanné de Poly Haven (fir_tree_01, CC0) pour le navigateur.
Le modèle d'origine pose 953 copies de deux rameaux d'aiguilles modelées (4 millions de triangles).
On photographie chaque rameau à plat (couleur, relief, épaisseur de neige), puis on repose une carte pliée à chaque place.
Usage : python3 sapin.py <dossier fir_tree_01/1k> <dossier de travail>"""
import bpy, json, sys, numpy as np
from collections import namedtuple
SRC, OUT = sys.argv[-2], sys.argv[-1]
g = json.load(open(f'{SRC}/fir_tree_01_1k.gltf')); buf = [np.memmap(f'{SRC}/{b["uri"]}', np.uint8, mode='r') for b in g['buffers']]
def acc(i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; n = {'SCALAR':1, 'VEC2':2, 'VEC3':3}[a['type']]; t = {5126:np.float32, 5125:np.uint32, 5123:np.uint16}[a['componentType']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); return np.frombuffer(buf[v['buffer']][o:o + a['count'] * n * t().itemsize].tobytes(), t).reshape(-1, n)
prim = lambda nom: next(p for p in g['meshes'][0]['primitives'] if nom in g['materials'][p['material']]['name'])
pt = prim('twig'); P = acc(pt['attributes']['POSITION']).astype(float); U = acc(pt['attributes']['TEXCOORD_0']); I = acc(pt['indices']).reshape(-1, 3).astype(np.int64)
# les deux familles de rameaux : (premier sommet, sommets par rameau, nombre)
FAM = [(0, 2583), (1477476, 1731)]; FIN = 5356347
Carte = namedtuple('Carte', 'A R c ext I U'); cartes = []; poses = []
for f, (o, N) in enumerate(FAM):
    A = P[o:o + N]; c = A.mean(0); w, E = np.linalg.eigh(np.cov((A - c).T)); R = E[:, ::-1].copy()   # colonnes : longueur, largeur, épaisseur
    if np.linalg.det(R) < 0: R[:, 2] *= -1
    q = (A - c) @ R; tri = I[(I >= o).all(1) & (I < o + N).all(1)] - o; cartes.append(Carte(q, R, c, (q.min(0), q.max(0)), tri, U[o:o + N]))
    A0 = A - c; pinv = np.linalg.pinv(A0); u = U[o:o + 40]; fin = FAM[1][0] if f == 0 else FIN   # un rameau recommence là où la suite d'uv recommence
    for k in np.where(np.abs(U[o:fin] - u[0]).max(1) < 2e-6)[0] + o:
        if k + N > fin or np.abs(U[k:k + 40] - u).max() > 2e-5: continue
        Q = P[k:k + N]; m = Q.mean(0); M = pinv @ (Q - m)
        if np.abs(A0 @ M - (Q - m)).max() < 3e-3: poses.append((f, m, R.T @ M))   # local (longueur, largeur, épaisseur) vers l'arbre
    print('famille', f, sum(p[0] == f for p in poses), 'ext', cartes[-1].ext, flush=True)
np.savez(f'{OUT}/poses.npz', f=[p[0] for p in poses], c=[p[1] for p in poses], M=[p[2] for p in poses], ext=[c.ext for c in cartes])
# --- prises de vue : dessus et côté, couleur / normale / hauteur
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.display_settings.display_device = 'sRGB'
sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.max_bounces = 0; sc.cycles.filter_width = 1.2
img = bpy.data.images.load(f'{SRC}/textures/fir_tree_01_twig_diff_1k.jpg'); nimg = bpy.data.images.load(f'{SRC}/textures/fir_tree_01_twig_nor_gl_1k.jpg'); nimg.colorspace_settings.name = 'Non-Color'
def matiere(quoi):
    m = bpy.data.materials.new(quoi); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0])
    if quoi == 'c': x = t.nodes.new('ShaderNodeTexImage'); x.image = img; t.links.new(x.outputs[0], e.inputs[0])
    else:
        x = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5,) * 3; a.inputs[2].default_value = (.5,) * 3; t.links.new(x.outputs['Normal' if quoi == 'n' else 'Position'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
    return m
MAT = {k:matiere(k) for k in 'cnp'}; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0, 0, 5)
rng = np.random.default_rng(11); VV, UU, II = [], [], []; n0 = 0
for i in range(34):   # 1,5 m de long, rameaux couchés, plus courts vers la pointe
    t = (i + .5) / 34; sd = 1 if i % 2 else -1; x = 1.42 * t ** .9; l = (.42 + .62 * np.sin(np.pi * min(1, .22 + t * .74))) * rng.uniform(.8, 1.1); a = sd * np.radians(rng.uniform(38, 62) * (1 - .55 * t)); c = cartes[i % 2]
    y0 = sd * .30 * l * np.sin(np.pi * min(1, .15 + .8 * t)) * rng.uniform(.2, 1.); q = c.A - [c.A[:, 0].min(), 0, 0]; q = q * l * [1, rng.choice([-1, 1]), 1]; R2 = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
    VV.append(q @ R2.T + [x, y0 * .5, rng.normal(0, .02)]); UU.append(c.U); II.append(c.I + n0); n0 += len(q)
q = np.vstack(VV); cartes.append(Carte(q, None, None, (q.min(0), q.max(0)), np.vstack(II), np.vstack(UU))); np.savez(f'{OUT}/branche.npz', lo=q.min(0), hi=q.max(0))
for f, c in enumerate(cartes):
    for vue in 'd':
        q = c.A; lo, hi = q.min(0), q.max(0); ce = (lo + hi) / 2
        me = bpy.data.meshes.new('r'); me.from_pydata((q - ce).tolist(), [], c.I.tolist()); uv = me.uv_layers.new(); uv.data.foreach_set('uv', (c.U[c.I.ravel()] * [1, -1] + [0, 1]).astype('f4').ravel()); me.polygons.foreach_set('use_smooth', [True] * len(c.I)); ob = bpy.data.objects.new('r', me); sc.collection.objects.link(ob)
        L, W = (hi - lo)[:2]; sc.render.resolution_x = 1024 if f == 2 else 512; sc.render.resolution_y = 512; cam.data.ortho_scale = L * 1.02; ob.scale = (1, L / W * (.5 if f == 2 else 1), 1)   # la carte remplit son carré
        for k in 'cnp': me.materials.clear(); me.materials.append(MAT[k]); sc.render.filepath = f'{OUT}/{f}{vue}{k}.exr'; bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(ob)
