"""Une branche d'épicéa faite aiguille par aiguille, à sa vraie taille, puis photographiée à plat pour le navigateur.
(Le sapin scanné de Poly Haven a des aiguilles de 8 cm : de loin, ses branches ressemblaient à des feuilles de chêne.)
Vues : la branche de dessus (trois longueurs), la frange de côté et de face (les ramilles qui pendent), la flèche du sommet.
Usage : python3 epicea.py <travail>            suivi de atlas_epicea.py, qui pose la neige et range tout dans une seule image"""
import bpy, sys, math, numpy as np
OUT = sys.argv[-1]; rng = np.random.default_rng(43)
nz = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9); lis = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))


class Rameau:
    """axes : lignes brisées (points, rayon au pied, rayon au bout) ; pousses : morceaux d'axe qui portent des aiguilles"""
    def __init__(s): s.axes, s.pousses = [], []

    def axe(s, p, d, L, *, courbe=0., pend=0., n=6, r=(.002, .0008), nu=0., age=0.):
        """part de p vers d ; courbe : tourne vers x+ (l'avant de la branche) ; pend : tombe"""
        d = nz(np.asarray(d, float)); P = [np.asarray(p, float)]; D = [d]; pas = L / n
        for i in range(n):
            d = nz(d + np.array([courbe / n, 0, -pend / n]) + rng.normal(0, .035, 3)); P.append(P[-1] + d * pas); D.append(d)
        P, D = np.array(P), np.array(D); s.axes.append((P, r)); s.pousses.append((P, D, nu, age)); return P, D


def le_long(P, D, t):
    k = t * (len(P) - 1); i = min(int(k), len(P) - 2); f = k - i; return P[i] * (1 - f) + P[i + 1] * f, nz(D[i] * (1 - f) + D[i + 1] * f)


def branche(L, W, *, serre=1., pend=1., vide=.30):
    """L : longueur ; W : demi-largeur. Les pousses de l'année sont au bout, le bois vieux du pied est nu."""
    s = Rameau(); P0, D0 = s.axe((0, 0, 0), (1, 0, .02), L, n=14, r=(.0045 + .004 * L, .0012), nu=vide, pend=.02); x = .07 * L; cote = 1
    while x < L * .985:
        t = x / L; cote = -cote; f = (.38 + .62 * lis(t / .34)) * (1 - t) ** .72 + .055; l = W * 1.18 * f * rng.uniform(.70, 1.14); x += (.050 - .022 * t) * rng.uniform(.6, 1.45) / serre * (1 if L > 1 else .8)
        if rng.random() < .07: continue
        p, d = le_long(P0, D0, t); a = math.radians((64 - 27 * t) * rng.uniform(.86, 1.14)); z0 = rng.normal(.02, .12)
        P1, D1 = s.axe(p, (math.cos(a), cote * math.sin(a), z0), l, courbe=.38, pend=.30 * pend * rng.uniform(.4, 1.5), n=7, r=(.0018 + .003 * l, .0008), nu=.05 if t > .4 else .16)
        y = .035; c2 = cote
        while y < l * .97:
            u = y / l; c2 = -c2; l2 = min(.19, (.46 * l * (.45 + .55 * lis(u / .22)) * (1 - u) ** .8 + .028) * rng.uniform(.65, 1.2)); y += .0245 * rng.uniform(.6, 1.5) / serre
            if rng.random() < .06: continue
            q, e = le_long(P1, D1, u); g = nz(np.cross(e, [0, 0, 1])); b = math.radians(rng.uniform(40, 58)); pen = rng.random() < .27 * pend   # une ramille sur quatre pend, c'est la frange de l'épicéa
            dd = e * math.cos(b) + g * c2 * math.sin(b) * (.55 if pen else 1) + np.array([0, 0, -.95 if pen else rng.normal(.02, .13)]); l2 *= rng.uniform(1., 1.7) if pen else 1
            P2, D2 = s.axe(q, dd, l2, courbe=.18, pend=(.9 if pen else .16) * pend, n=4, r=(.0012, .0007))
            if l2 > .085:
                v = .03; c3 = c2
                while v < l2 * .85:
                    c3 = -c3; w = v / l2; k, h = le_long(P2, D2, w); g3 = nz(np.cross(h, [0, .2, 1])); b3 = math.radians(rng.uniform(38, 54)); s.axe(k, h * math.cos(b3) + g3 * c3 * math.sin(b3), max(.02, .40 * l2 * (1 - w)) * rng.uniform(.7, 1.2), pend=.12, n=3, r=(.0010, .0006)); v += .026 * rng.uniform(.7, 1.4)
    return s


def fleche(L):
    """le sommet : la pousse de l'année, droite, et sa couronne de rameaux courts qui montent"""
    s = Rameau(); P0, D0 = s.axe((0, 0, 0), (1, 0, 0), L, n=8, r=(.006, .0012), nu=0.)
    for t0, n, l in ((.10, 5, .23), (.30, 3, .10), (.46, 5, .17), (.66, 3, .07), (.76, 4, .11)):
        for i in range(n):
            a = 2 * math.pi * (i + rng.uniform(-.25, .25)) / n; p, d = le_long(P0, D0, min(.98, t0 + rng.uniform(-.02, .02))); m = rng.uniform(.62, .95); P1, D1 = s.axe(p, (m, math.cos(a), math.sin(a)), l * rng.uniform(.7, 1.15), courbe=.5, n=5, r=(.0022, .0008))
            for v in np.arange(.045, l * .8, .03): q, e = le_long(P1, D1, min(.95, v / l)); g = nz(np.cross(e, rng.normal(0, 1, 3))); s.axe(q, e + g * .8, .05 * rng.uniform(.6, 1.2), n=3, r=(.0010, .0006))
    return s


def aiguilles(s, densite=1350, lon=(.0115, .0172)):
    """une aiguille : un losange effilé, large de 1,5 mm, qui part du rameau vers l'avant, tout autour, un peu moins dessous"""
    B, T, N, C = [], [], [], []
    for P, D, nu, age in s.pousses:
        seg = np.linalg.norm(np.diff(P, axis=0), axis=1); L = seg.sum(); n = int(L * (1 - nu) * densite * rng.uniform(.85, 1.1))
        if n < 4: continue
        t = nu + (1 - nu) * (np.arange(n) + rng.random(n)) / n; k = t * (len(P) - 1); i = np.minimum(k.astype(int), len(P) - 2); f = (k - i)[:, None]; p = P[i] * (1 - f) + P[i + 1] * f; d = nz(D[i] * (1 - f) + D[i + 1] * f)
        a = rng.uniform(0, 2 * math.pi, n); u = nz(np.cross(d, [.03, .05, 1.])); w = np.cross(u, d); w[w[:, 2] < 0] *= -1; r = u * np.cos(a)[:, None] + w * (np.sin(a) * np.where(np.sin(a) < 0, .45, .85))[:, None]; r = nz(r)
        o = np.radians(rng.uniform(38, 62, n) * (1 - .35 * lis((t - .86) / .14))); q = nz(d * np.cos(o)[:, None] + r * np.sin(o)[:, None] + rng.normal(0, .06, (n, 3))); l = rng.uniform(*lon, n) * (1 - .25 * lis((t - .92) / .08))
        B.append(p + r * .0008); T.append(p + r * .0008 + q * l[:, None]); N.append(nz(w + r * .55 + rng.normal(0, .22, (n, 3)))); C.append(np.clip(rng.normal(.45, .17, n) + .35 * lis((t - .72) / .28), 0, 1))
    B, T, N, C = map(np.concatenate, (B, T, N, C)); ax = nz(T - B); W = nz(np.cross(ax, N)) * .00078; m = B * .45 + T * .55; n = len(B)
    V = np.stack([B - W * .7, B + W * .7, m + W, T, m - W], 1).reshape(-1, 3); F = (np.array([[0, 1, 2], [0, 2, 4], [4, 2, 3]])[None] + np.arange(n)[:, None, None] * 5).reshape(-1, 3); return V, F, np.repeat(C, 5)


def bois(s, k=5):
    V, F, o = [], [], 0
    for P, (r0, r1) in s.axes:
        n = len(P); d = nz(np.gradient(P, axis=0)); a = nz(np.cross(d, [.13, .31, .94])); b = np.cross(d, a); r = np.linspace(r0, r1, n)[:, None]
        for j in range(k): q = 2 * math.pi * j / k; V.append(P + (a * math.cos(q) + b * math.sin(q)) * r)
        i, j = np.meshgrid(np.arange(n - 1), np.arange(k), indexing='ij'); i, j = i.ravel(), j.ravel(); j2 = (j + 1) % k; A, B_, C, D = j * n + i, j2 * n + i, j2 * n + i + 1, j * n + i + 1; F.append(np.r_[np.c_[A, B_, C], np.c_[A, C, D]] + o); o += n * k
    return np.vstack(V), np.vstack(F)


def maille(nom, V, F, c):
    me = bpy.data.meshes.new(nom); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype('f4').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype('i4').ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 3, dtype='i4')); me.update(calc_edges=True)
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', c.astype('f4').ravel()); o = bpy.data.objects.new(nom, me); sc.collection.objects.link(o); return o


bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.use_denoising = False; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.render.threads_mode = 'AUTO'
sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.max_bounces = 0; sc.cycles.filter_width = 1.3; sc.cycles.use_adaptive_sampling = False


def matiere(quoi):
    m = bpy.data.materials.new(quoi); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], o.inputs[0])
    if quoi == 'c':   # couleur, assombrie là où les autres aiguilles la cachent du ciel
        a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; x = t.nodes.new('ShaderNodeAmbientOcclusion'); x.inputs['Distance'].default_value = .16; x.samples = 6; g = t.nodes.new('ShaderNodeMath'); g.operation = 'POWER'; g.inputs[1].default_value = 1.25; t.links.new(x.outputs['AO'], g.inputs[0]); k = t.nodes.new('ShaderNodeVectorMath'); k.operation = 'SCALE'; t.links.new(a.outputs[0], k.inputs[0]); t.links.new(g.outputs[0], k.inputs['Scale']); t.links.new(k.outputs[0], e.inputs[0])
    else:
        x = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5,) * 3; a.inputs[2].default_value = (.5,) * 3; t.links.new(x.outputs['Normal' if quoi == 'n' else 'Position'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
    return m


MAT = {k: matiere(k) for k in 'cnp'}; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; cam.data.clip_end = 20; sc.collection.objects.link(cam); sc.camera = cam
# cadres, en mètres : (début, fin) en long, puis en large (d) ou en hauteur (c, f). sapins.js pose ses cartes avec les mêmes.
CADRE = dict(A=(-.02, 2.06, -.525, .475), B=(-.02, 1.428, -.368, .368), C=(-.012, .738, -.30, .30), F=(-.012, .738, -.16, .16), Ac=(-.02, 2.06, -.34, .10), Af=(-.525, .475, -.34, .10))
VERT = np.array([[.030, .058, .024], [.062, .098, .034]]); BOIS = np.array([.115, .075, .048])   # du vieux vert sombre à la pousse de l'an passé


def modele(s):
    V, F, c = aiguilles(s); Vb, Fb = bois(s); col = VERT[0] * (1 - c[:, None]) + VERT[1] * c[:, None]; A = maille('aiguilles', V, F, np.c_[col, np.ones(len(V))]); B = maille('bois', Vb, Fb, np.c_[np.tile(BOIS, (len(Vb), 1)), np.ones(len(Vb))]); print('aiguilles', len(V) // 5, 'axes', len(s.axes), 'étendue', V.min(0).round(3), V.max(0).round(3), flush=True); return A, B


def photo(nom, obs, vue, x0, x1, y0, y1, px, py, spp=48):
    """vue d : de dessus (x, y) ; c : de côté (x, z) ; f : de face (y, z)"""
    L, H = x1 - x0, y1 - y0; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = L; sc.render.resolution_x, sc.render.resolution_y = px, py; sc.render.pixel_aspect_x = 1; sc.render.pixel_aspect_y = 1
    asp = (px / py) / (L / H)   # on étire l'image, pas la branche
    if asp > 1: sc.render.pixel_aspect_y = asp
    else: sc.render.pixel_aspect_x = 1 / asp
    if vue == 'd': cam.location = (cx, cy, 6); cam.rotation_euler = (0, 0, 0)
    elif vue == 'c': cam.location = (cx, -6, cy); cam.rotation_euler = (math.pi / 2, 0, 0)
    else: cam.location = (8, cx, cy); cam.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    for k in 'cnp':
        for o in obs: o.data.materials.clear(); o.data.materials.append(MAT[k])
        sc.cycles.samples = spp if k == 'c' else 24; sc.render.filepath = f'{OUT}/{nom}_{k}.exr'; bpy.ops.render.render(write_still=True)


def efface(obs): [bpy.data.objects.remove(o) for o in obs]


if __name__ == '__main__':
    o = modele(branche(2.0, .60, serre=1.22)); photo('A', o, 'd', *CADRE['A'], 2048, 960); photo('Ac', o, 'c', *CADRE['Ac'], 1400, 352); photo('Af', o, 'f', *CADRE['Af'], 648, 352); efface(o)
    o = modele(branche(1.41, .47, serre=1.18, vide=.24)); photo('B', o, 'd', *CADRE['B'], 1448, 736); efface(o)
    o = modele(branche(.72, .33, serre=1.2, pend=.6, vide=.10)); photo('C', o, 'd', *CADRE['C'], 600, 480); efface(o)
    o = modele(fleche(.72)); photo('F', o, 'd', *CADRE['F'], 600, 224); efface(o)
