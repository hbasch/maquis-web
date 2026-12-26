"""Les vrais objets des deux cuisines : relevés et modèles libres de droits (Poly Haven, CC0), allégés, avec toutes leurs images dans une seule planche.
bidon de lait, corbeille d'osier, rouet, marmite et bassine de cuivre, pot de grès, bougeoir, pendule des années trente.
cui_objets.glb         : une maille par objet, en mètres, le pied à l'origine ; uv dans la planche
cui_objets_diff.webp   : couleur, les creux déjà assombris ; transparence : 1 - métal / 2 (jamais nulle, sinon certains navigateurs y perdent la couleur)
cui_objets_nor_gl.webp : relief (rouge, vert), brillant (bleu)
Usage : python3 cuisine_objets.py <dossier des relevés> <assets/reel>"""
import bpy, sys, os, glob, numpy as np
from PIL import Image
SRC, OUT = sys.argv[-2:]; LW, LH = 2048, 1536
# nom, dossier, place dans la planche (x, y, côté), triangles gardés, échelle, force des creux
LISTE = [('rouet', 'tools-and-equipment/spinning_wheel_01', 0, 0, 1024, 11000, .90), ('bidon', 'food-and-kitchen/metal_jug', 1024, 0, 512, 2600, 1.32), ('corbeille', 'containers-and-storage/wicker_basket_01', 1536, 0, 512, 6000, 1.22),
         ('marmite', 'food-and-kitchen/brass_pot_01', 1024, 512, 512, 1900, .80), ('bassine', 'food-and-kitchen/brass_pot_02', 1536, 512, 512, 1700, 1.0), ('gres', 'food-and-kitchen/ceramic_pot', 0, 1024, 512, 1800, .40),
         ('bougeoir', 'lighting/wooden_candlestick', 512, 1024, 512, 1300, 1.0), ('pendule', 'electronics-and-appliances/mantel_clock_01', 1024, 1024, 512, 5200, 1.22)]
D = np.ones((LH, LW, 4), 'f4'); N = np.zeros((LH, LW, 3), 'f4'); N[..., :2] = .5; N[..., 2] = .6
bpy.ops.wm.read_factory_settings(use_empty=True); lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); s8 = lambda c: np.clip(np.where(c <= .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055), 0, 1)
faits = []
for nom, dos, x, y, c, tri, ech in LISTE:
    d = f'{SRC}/{dos}/1k'; n = dos.split('/')[1]; avant = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=glob.glob(d + '/*.gltf')[0]); neuf = [o for o in bpy.data.objects if o not in avant]
    for o in neuf:
        if o.type == 'MESH' and any('glass' in (m.name if m else '') for m in o.data.materials): bpy.data.objects.remove(o, do_unlink=True)
    neuf = [o for o in bpy.data.objects if o not in avant and o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in neuf: o.select_set(True)
    bpy.context.view_layer.objects.active = neuf[0]
    if len(neuf) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = nom
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT'); n0 = len(o.data.polygons)
    if n0 > tri: k = o.modifiers.new('d', 'DECIMATE'); k.ratio = tri / n0; k.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d')
    m = o.data; P = np.empty(len(m.vertices) * 3, 'f4'); m.vertices.foreach_get('co', P); P = P.reshape(-1, 3) * ech; m.vertices.foreach_set('co', P.ravel()); u = m.uv_layers.active.data; U = np.empty(len(u) * 2, 'f4'); u.foreach_get('uv', U); U = U.reshape(-1, 2); print(nom, n0, '->', len(m.polygons), 'taille', np.ptp(P, axis=0).round(3), 'uv', U.min(0).round(3), U.max(0).round(3), flush=True)
    U = np.clip(U, 0, 1); q = 3 / c; U = q + U * (1 - 2 * q); U[:, 0] = (x + U[:, 0] * c) / LW; U[:, 1] = 1 - (y + (1 - U[:, 1]) * c) / LH; u.foreach_set('uv', U.astype('f4').ravel()); m.materials.clear(); m.validate(); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); bpy.ops.object.shade_smooth_by_angle(angle=.9) if hasattr(bpy.ops.object, 'shade_smooth_by_angle') else None; m.update()
    im = lambda k: np.asarray(Image.open(glob.glob(f'{d}/textures/*_{k}_1k.jpg')[0]).convert('RGB').resize((c - 6, c - 6), Image.LANCZOS), 'f4') / 255
    a, no, arm = im('diff'), im('nor_gl'), im('arm'); v = lin(a) * (arm[..., :1] ** 1.5 * .92 + .08); T = np.s_[y:y + c, x:x + c]; bord = lambda t: np.pad(t, ((3, 3), (3, 3), (0, 0)), 'edge'); D[T] = bord(np.dstack([s8(v), 1 - .5 * arm[..., 2]])); N[T] = bord(np.dstack([no[..., 0], no[..., 1], arm[..., 1]])); faits.append((nom, o, float(arm[..., 2].mean()))); print('   metal', round(float(arm[..., 2].mean()), 3), 'brillant', round(float(arm[..., 1].mean()), 3), flush=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=f'{OUT}/cui_objets.glb', export_format='GLB', export_yup=True, export_materials='NONE', export_texcoords=True, export_normals=True, export_animations=False, export_skins=False)
Image.fromarray((np.clip(D, 0, 1) * 255 + .5).astype('u1')).save(f'{OUT}/cui_objets_diff.webp', quality=84, method=6, exact=True, alpha_quality=25); Image.fromarray((np.clip(N, 0, 1) * 255 + .5).astype('u1')).save(f'{OUT}/cui_objets_nor_gl.webp', quality=84, method=6); print('REUSSI')
