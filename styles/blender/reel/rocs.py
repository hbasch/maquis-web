# rocs.py <dossier des relevés> <assets/reel> : quatre vrais blocs relevés en photos (Poly Haven, CC0 : namaqualand_boulder_03 à 06), allégés pour le jeu.
#  - la forme est réduite à deux ou trois mille triangles et dépliée à neuf ; ce qu'elle perd passe dans une image de relief, cuite depuis le relevé ;
#  - la couleur d'origine (un grès ocre) n'est pas gardée : seulement son grain, ses veines et l'ombre des creux, en gris. La teinte du calcaire, la mousse et la neige sont posées dans le jeu (reel/matieres.js, « roc »).
# Sorties : rocs.glb (roc3 à roc6, l'origine au milieu du pied) et roc3..6_{diff,nor_gl}.webp.
import bpy, bmesh, sys, os, cv2, numpy as np
from PIL import Image
SRC, OUT = sys.argv[-2:]; LISTE = [(3, 3400, 1024), (4, 3400, 1024), (5, 2200, 1024), (6, 2200, 1024)]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 6; sc.cycles.use_denoising = False
def seul(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def pixels(im): a = np.empty(im.size[0] * im.size[1] * 4, 'f4'); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[::-1]
def deplier(o):   # six grands morceaux, un par côté : les faces prennent l'avis de leurs voisines, puis les miettes rejoignent le morceau d'à côté
    b = bmesh.new(); b.from_mesh(o.data); b.faces.ensure_lookup_table(); b.normal_update(); n = len(b.faces); N = np.array([f.normal for f in b.faces]); V = [[g.index for e in f.edges for g in e.link_faces if g is not f] for f in b.faces]; AX = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float); s = N @ AX.T; l = s.argmax(1)
    for _ in range(40): v = np.zeros((n, 6)); [v[i].__setitem__(l[j], v[i][l[j]] + 1) for i in range(n) for j in V[i]]; l = (s + .55 * v).argmax(1)
    for _ in range(6):
        vu = np.full(n, -1); G = []
        for i in range(n):
            if vu[i] >= 0: continue
            q = [i]; vu[i] = len(G)
            for x in q:
                for y in V[x]:
                    if vu[y] < 0 and l[y] == l[x]: vu[y] = len(G); q.append(y)
            G.append(q)
        petits = [g for g in G if len(g) < n * .03]
        if not petits or len(G) < 3: break
        for g in petits: d = [l[y] for x in g for y in V[x] if vu[y] != vu[x]]; l[g] = max(set(d), key=d.count) if d else l[g[0]]
    for e in b.edges: e.seam = bool(len(e.link_faces) == 2 and l[e.link_faces[0].index] != l[e.link_faces[1].index])
    b.to_mesh(o.data); b.free(); o.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.004); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=.006); bpy.ops.object.mode_set(mode='OBJECT'); print('  morceaux', len(G), sorted(map(len, G))[::-1][:9])
bas = []
for n, cible, px in LISTE:
    avant = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{SRC}/b{n}/namaqualand_boulder_0{n}_1k.gltf'); haut = next(o for o in bpy.data.objects if o not in avant and o.type == 'MESH'); seul(haut); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    P = np.empty(len(haut.data.vertices) * 3, 'f4'); haut.data.vertices.foreach_get('co', P); P = P.reshape(-1, 3); pied = P[P[:, 2] < P[:, 2].min() + .25 * np.ptp(P[:, 2])]; dec = np.array([*(pied[:, :2].min(0) + pied[:, :2].max(0)) / 2, P[:, 2].min()]); haut.data.vertices.foreach_set('co', (P - dec).ravel()); haut.data.update()
    o = haut.copy(); o.data = haut.data.copy(); o.name = o.data.name = f'roc{n}'; sc.collection.objects.link(o); seul(o); bpy.ops.mesh.customdata_custom_splitnormals_clear()
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); b.to_mesh(o.data); b.free()
    t = sum(len(p.vertices) - 2 for p in o.data.polygons); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = cible / t; bpy.ops.object.modifier_apply(modifier='d'); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    deplier(o)
    ma = bpy.data.materials.new(f'roc{n}'); ma.use_nodes = True; o.data.materials.clear(); o.data.materials.append(ma); nt = ma.node_tree; cuit = {}
    for q in ('relief', 'couleur', 'creux'): im = bpy.data.images.new(f'{q}{n}', px, px, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; k = nt.nodes.new('ShaderNodeTexImage'); k.image = im; cuit[q] = k
    e = max(o.dimensions) * .02; opt = dict(use_selected_to_active=True, cage_extrusion=e, max_ray_distance=e * 2.5, margin=10)
    def cuire(q, **k): nt.nodes.active = cuit[q]; seul(haut); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(**k, **opt)
    cuire('relief', type='NORMAL', normal_space='TANGENT'); cuire('couleur', type='DIFFUSE', pass_filter={'COLOR'}); sc.cycles.samples = 24; cuire('creux', type='AO'); sc.cycles.samples = 6
    N = pixels(cuit['relief'].image)[..., :3]; C = pixels(cuit['couleur'].image)[..., :3]; A = pixels(cuit['creux'].image)[..., 0]
    L = C @ np.array([.30, .55, .15], 'f4'); plein = L > .002; moy = float(np.median(L[plein])); L = np.where(plein, L, moy)
    flou = cv2.resize(cv2.resize(L, (48, 48), interpolation=cv2.INTER_AREA), (px, px), interpolation=cv2.INTER_CUBIC)
    D = (L / np.maximum(flou, .2 * moy)) ** .85 * (np.maximum(flou, .2 * moy) / moy) ** .30; D *= .50 / float(np.median(D[plein])); D = np.clip(D, .06, 1.) * (.35 + .65 * np.clip(A, 0, 1) ** .8)
    Image.fromarray((np.clip(D, 0, 1) * 255).astype('u1')).convert('RGB').save(f'{OUT}/roc{n}_diff.webp', quality=82, method=6); Image.fromarray((np.clip(N, 0, 1) * 255).astype('u1')).save(f'{OUT}/roc{n}_nor_gl.webp', quality=84, method=6)
    print(f'roc{n}', t, '->', len(o.data.polygons), [round(x, 2) for x in o.dimensions], 'clarté', round(moy, 3), 'creux', round(float(A[plein].mean()), 2), [os.path.getsize(f'{OUT}/roc{n}_{s}.webp') // 1024 for s in ('diff', 'nor_gl')], 'Ko', flush=True)
    nt.nodes.clear(); bpy.data.objects.remove(haut); o.hide_render = True; bas.append(o)   # sinon il ferait de l'ombre au suivant, posé au même endroit
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in bas]
bpy.ops.export_scene.gltf(filepath=f'{OUT}/rocs.glb', use_selection=True, export_yup=True, export_apply=True, export_animations=False, export_materials='NONE', export_tangents=False); print('rocs.glb', os.path.getsize(f'{OUT}/rocs.glb') // 1024, 'Ko')
