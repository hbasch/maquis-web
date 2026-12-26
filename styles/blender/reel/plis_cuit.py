# cuit.py <habit> <dossier de sortie> <sim.npz>[,<piece>] … : range les plis simulés d'un habit : déplacement de la maille du jeu (deux fois plus fine) et images de relief et d'ombre
# Réglages des hauts : LISSE, FER, SEUIL = le lissage de tout le tissu, celui des points pincés, où ils commencent ; AMP = les plis creusés d'autant ; MAILLE = le lissage de la maille du jeu (elle ne garde que les grands plis) ; AOD = la portée de l'ombre ; FIN = 1 : la maille du haut est affinée une fois et rangée à part, pour plis_veste.py ; FIN = 2 : rangée telle quelle, si ses carreaux ont déjà moins d'un centimètre et demi. SORT = un autre nom d'image, pour l'homme qui a la sienne. COUT = la finesse du détail d'origine qu'on garde (14 : tout ; 4 : les seules coutures). TIENT = 1 : on lisse les plis et non la forme ; un devant boutonné ne s'ouvre pas, une manche ne maigrit pas.
import sys, bpy, numpy as np, time, os, pickle
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree
A = '/home/user/maquis-web/styles/assets/reel'; hab, out = sys.argv[1:3]; SORT = os.environ.get('SORT', hab); T = 2048; t0 = time.time()
def net(f): return list(dict.fromkeys(int(i) for i in f))
def sub(V, F, n, simple=True, UV=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('m'); me.from_pydata([tuple(map(float, v)) for v in V], [], F); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob)
    if UV is not None: u = me.uv_layers.new(name='u'); u.data.foreach_set('uv', np.array([c for f in UV for c in f], 'f4').ravel())
    m = ob.modifiers.new('s', 'SUBSURF'); m.levels = n; m.subdivision_type = 'SIMPLE' if simple else 'CATMULL_CLARK'; m.boundary_smooth = 'PRESERVE_CORNERS'; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); FF = np.array([list(p.vertices) for p in e.polygons]); u = None
    if UV is not None: u = np.empty(len(e.loops) * 2, 'f4'); e.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 4, 2)
    return P.reshape(-1, 3).astype(float), FF, u
def porte(V, F, n, a):   # une valeur par point, portée sur la maille plus fine
    r = []
    for i in range(0, a.shape[1], 3): b = np.zeros((len(V), 3)); b[:, :min(3, a.shape[1] - i)] = a[:, i:i + 3]; r.append(sub(b, F, n)[0])
    return np.concatenate(r, 1)[:, :a.shape[1]]
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def normales(P, F):   # par angle, comme Blender
    n = np.zeros_like(P)
    for k in range(4):
        a, b, c = P[F[:, k]], P[F[:, (k + 1) % 4]], P[F[:, k - 1]]; u, v = nrm(b - a), nrm(c - a); n_ = nrm(np.cross(b - a, c - a)); np.add.at(n, F[:, k], n_ * np.arccos(np.clip((u * v).sum(1), -1, 1))[:, None])
    return nrm(n)
def lisse(P, F, k, l=.5):
    E = np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]); d = np.bincount(E.ravel(), minlength=len(P))[:, None]
    for _ in range(k): s = np.zeros_like(P); np.add.at(s, E[:, 0], P[E[:, 1]]); np.add.at(s, E[:, 1], P[E[:, 0]]); P = P * (1 - l) + l * s / d
    return P
def cadre(P, F, N):   # un repère par point qui ne dépend que de la maille : la normale et la direction du premier voisin
    v = np.full(len(P), -1); 
    for k in range(4): a, b = F[:, k], F[:, (k + 1) % 4]; m = v[a] < 0; v[a[m]] = b[m]
    t = P[v] - P; t = nrm(t - N * (t * N).sum(1, keepdims=True)); cadre.v = v; return np.stack([t, np.cross(N, t), N], 2)
SOM = np.zeros((T * T, 3)); POIDS = np.zeros(T * T); ombre = np.ones((T, T)); SOMC = np.zeros(T * T); mAO = np.zeros((T, T), bool); depl = {}
for arg in sys.argv[3:]:
    f_, pi = (arg.split(',') + ['bas'])[:2]; D = np.load(f_); V, W, R, Pj, J, n = D['V'], D['W'], D['R'], D['Pj'], D['J'], int(D['nivo']); F = [net(f) for f in D['faces']]; UVL = [[tuple(c) for c in u[:len(f)]] for u, f in zip(D['UVL'], F)]; FF = D['F']; TIENT = pi == 'haut' and bool(os.environ.get('TIENT')); K0 = D['lisse'].astype(float) if TIENT else 0; P = lisse(D['P'].astype(float) - K0, FF, 1 if pi == 'bas' else int(os.environ.get('LISSE', 1)), .45) + K0; UF = D['UV'].reshape(-1, 4, 2).astype(float)
    # là où le tissu s'est pris dans lui-même (un point pincé, un trou noir), on le repasse
    fn = np.cross(P[FF[:, 2]] - P[FF[:, 0]], P[FF[:, 3]] - P[FF[:, 1]]); fn = nrm(fn); sm = np.zeros_like(P); nb = np.zeros(len(P)); [np.add.at(sm, FF[:, k], fn) for k in range(4)]; [np.add.at(nb, FF[:, k], 1) for k in range(4)]; mal = (np.linalg.norm(sm, axis=1) / nb < (.80 if pi == 'bas' else float(__import__('os').environ.get('SEUIL', .80)))) * 1.; print('points pincés', int(mal.sum()))
    E_ = np.concatenate([FF[:, [i, (i + 1) % 4]] for i in range(4)]); dg = np.bincount(E_.ravel(), minlength=len(P)); den = mal.copy()
    for _ in range(3): t = np.zeros(len(P)); np.add.at(t, E_[:, 0], den[E_[:, 1]]); np.add.at(t, E_[:, 1], den[E_[:, 0]]); den = np.maximum(mal * .6, t / dg)
    gr = den > .16; print('repassés', int(gr.sum()), 'sur', len(P)); w_ = gr * 1.
    for _ in range(4): t = np.zeros(len(P)); np.add.at(t, E_[:, 0], w_[E_[:, 1]]); np.add.at(t, E_[:, 1], w_[E_[:, 0]]); w_ = np.maximum(gr * 1., .5 * w_ + .5 * t / dg)
    P = P + (lisse(P, FF, 30 if pi == 'bas' else int(os.environ.get('FER', 30)), .5) - P) * w_[:, None]
    amp = float(os.environ.get('AMP', 1))
    if pi == 'haut' and amp != 1:   # la lumière d'hiver est douce : les plis sont creusés d'autant, sauf au bord (col, poignets, ourlet) et là où on a repassé
        e_, c_ = np.unique(np.sort(E_, 1), axis=0, return_counts=True); db = np.full(len(P), 99.); db[np.unique(e_[c_ == 1])] = 0
        for _ in range(14): t = db.copy(); np.minimum.at(t, E_[:, 0], db[E_[:, 1]] + 1); np.minimum.at(t, E_[:, 1], db[E_[:, 0]] + 1); db = t
        L0 = D['lisse'].astype(float); dl = P - L0; dh = dl - lisse(dl, FF, 260); wa = porte(V, F, n, W)[:, [6, 7, 8, 12, 13, 14]].sum(1); ye = (Pj[6][1] + Pj[12][1]) / 2; mk = np.clip((db - 2) / 9, 0, 1) * (1 - .8 * w_) * (1 - .6 * np.clip(wa, 0, 1)) * np.where(wa > .5, 1, np.clip((ye - .01 - P[:, 1]) / .10, 0, 1)); print('épaule', ye.round(3), P[:, 1].min().round(3), P[:, 1].max().round(3)); print('plis creusés', amp, 'cm', np.percentile(np.linalg.norm(dh * mk[:, None], axis=1) * 100, [50, 90, 99]).round(2)); P = P + (amp - 1) * dh * mk[:, None]
    if arg.endswith(',poignets'):   # une manchette boutonnée ne plisse pas : elle garde sa coupe
        L_ = D['lisse'].astype(float); Wf = porte(V, F, n, W); ID_ = dict(forL=7, handL=8, forR=13, handR=14)
        for q in 'LR': a_, b_ = Pj[ID_['for' + q]], Pj[ID_['hand' + q]]; t_ = (L_ - a_) @ (b_ - a_) / ((b_ - a_) @ (b_ - a_)); m_ = np.clip((t_ - .70) / .14, 0, 1); m_ = m_ * m_ * (3 - 2 * m_) * (Wf[:, [ID_['for' + q], ID_['hand' + q]]].sum(1) > .5); P = P + (L_ - P) * m_[:, None]
    n1 = 1 if pi == 'bas' or os.environ.get('FIN') == '1' else 0   # le pantalon du jeu est affiné une fois, les hauts gardent leur maille
    if n1: V1, F1, _ = sub(V, F, 1); W1 = porte(V, F, 1, W)
    else: V1, F1, W1 = V, np.array([f if len(f) == 4 else f + f[-1:] for f in F]), W
    F1l = [net(f) for f in F1]; Vf = sub(V, F, n)[0]; V1f, FFb, _ = sub(V1, F1l, n - n1) if n > n1 else (V1, F1, None); d, ix = cKDTree(V1f).query(Vf); d1, i1 = cKDTree(Vf).query(V1); print(pi, 'points', len(V), len(V1), len(P), 'écart', d.max(), d1.max())
    Q1 = (lisse(P - K0, FF, 2 if pi == 'bas' else int(os.environ.get('MAILLE', 2))) + K0)[i1]; M = np.einsum('ij,jkl->ikl', W1, R); tr = W1 @ (Pj - np.einsum('jkl,jl->jk', R, J)); r1 = np.linalg.solve(M, (Q1 - tr)[..., None])[..., 0]   # remis dans la pose de repos
    if pi == 'haut' and os.environ.get('FIN'): np.savez_compressed(f'{out}/fin_{SORT}.npz', V=V.astype('f4'), F=np.array([f if len(f) == 4 else f + f[-1:] for f in F]).astype('i4'), V1=V1.astype('f4'), F1=np.asarray(F1).astype('i4'), r1=r1.astype('f4'), uv1=(sub(V, F, 1, UV=UVL)[2] if n1 else D['UVL']).astype('f4'))
    C = cadre(V1, F1, normales(V1, F1)); dd = np.einsum('ikj,ik->ij', C, r1 - V1); print('déplacement cm', np.percentile(np.linalg.norm(dd, axis=1) * 100, [50, 90, 99, 100]).round(1)); 
    if pi == 'bas': depl[pi] = dd
    elif not os.environ.get('FIN'):   # par point de l'habit d'origine, avec le voisin qui oriente le repère ; le premier homme donné passe avant les autres
        ho = f_.split('/')[-1].split('.')[0].split('_')[1]; i0 = pickle.load(open(os.environ.get('GENS', '/tmp/drap/gens.pkl'), 'rb'))[ho]['id0']; n0 = max(i0.max() + 1, len(depl.get('haut', [])), 20000); A_, B_ = depl.get('haut', np.zeros((n0, 3))), depl.get('haut_v', np.full(n0, -1)); li = B_[i0] < 0; A_[i0[li]] = dd[li]; B_[i0[li]] = i0[cadre.v[li]]; depl['haut'], depl['haut_v'] = A_, B_
    N1 = normales(Q1, F1); a = porte(Q1, F1l, n - n1, np.c_[Q1, N1])[ix] if n > n1 else np.c_[Q1, N1][ix]; B, Nb = a[:, :3], nrm(a[:, 3:]); Nf = normales(P, FF)
    cr = sum(np.tanh(((lisse(P, FF, k_) - P) * Nf).sum(1) / e_) * p_ for k_, e_, p_ in ((12, .0022, .45), (70, .0060, .65)))
    cr = cr - lisse(np.repeat(cr[:, None], 3, 1), FF, 260)[:, 0]   # le corps est bombé : on n'en garde que les plis
    som = np.zeros((T * T, 3)); poids = np.zeros(T * T); fx = D['fixe'] if 'fixe' in D.files else np.zeros(len(P), bool); vifs = ~fx[FF].any(1)
    somc = np.zeros(T * T); G = 12; bc = np.array([(i + .33, j + .33) for i in range(G) for j in range(G - i)]) / (G + .0); bc = np.c_[bc, 1 - bc.sum(1)]; bc = bc[bc[:, 2] > 0]
    for tri in ((0, 1, 2), (0, 2, 3)):
        I = FF[:, tri]; u = UF[:, tri].copy(); u[..., 1] = 1 - u[..., 1]; p = B[I]; e1, e2 = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]; d1_, d2_ = u[:, 1] - u[:, 0], u[:, 2] - u[:, 0]; nf = np.cross(e1, e2); ar = np.linalg.norm(nf, axis=1, keepdims=True); ok = vifs & (ar[:, 0] > 1e-9) & (np.abs(d1_[:, 0] * d2_[:, 1] - d1_[:, 1] * d2_[:, 0]) > 1e-10); nf = nf / (ar + 1e-15)
        g1, g2 = np.cross(e2, nf), np.cross(nf, e1)   # gradients des coordonnées de texture sur la face
        TT = g1 * d1_[:, :1] + g2 * d2_[:, :1]; BB = g1 * d1_[:, 1:] + g2 * d2_[:, 1:]; s = 1 / np.sqrt(np.maximum((TT ** 2).sum(1), (BB ** 2).sum(1)) + 1e-30)[:, None]; TT, BB = TT * s, BB * s
        for b in bc:
            x = np.einsum('k,ikj->ij', b, u); n_ = nrm(np.einsum('k,ikj->ij', b, Nf[I])); m_ = nrm(np.einsum('k,ikj->ij', b, Nb[I])); 
            t_ = TT - m_ * (TT * m_).sum(1, keepdims=True); b_ = BB - m_ * (BB * m_).sum(1, keepdims=True); S = np.stack([t_, b_, m_], 2); ok2 = ok & (np.abs(np.linalg.det(S)) > 1e-3); q = np.zeros_like(n_); q[ok2] = nrm(np.linalg.solve(S[ok2], n_[ok2][..., None])[..., 0]); q = q[ok2]; q[:, 2] = np.maximum(q[:, 2], .15); q = nrm(q); px = np.clip((x[ok2] * T).astype(int), 0, T - 1); k = px[:, 1] * T + px[:, 0]
            for c in range(3): som[:, c] += np.bincount(k, q[:, c], T * T)
            somc += np.bincount(k, np.einsum('k,ik->i', b, cr[I])[ok2], T * T)
            poids += np.bincount(k, minlength=T * T)
    v_ = (POIDS == 0) & (poids > 0) & ~mAO.ravel(); SOM[v_] = som[v_]; (SOMC.__setitem__(v_, somc[v_]) if pi == 'haut' else None); POIDS[v_] = poids[v_]
    # l'ombre des creux, par lancer de rayons sur le tissu simulé
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; me = bpy.data.meshes.new('m'); me.from_pydata([tuple(map(float, v)) for v in P], [], FF.tolist()); me.uv_layers.new(name='u').data.foreach_set('uv', UF.astype('f4').ravel()); me.shade_smooth(); ob = bpy.data.objects.new('m', me); S.collection.objects.link(ob); im = bpy.data.images.new('ao', 1024, 1024, float_buffer=True); mt = bpy.data.materials.new('m'); mt.use_nodes = True; tx = mt.node_tree.nodes.new('ShaderNodeTexImage'); tx.image = im; mt.node_tree.nodes.active = tx; me.materials.append(mt); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    S.render.engine = 'CYCLES'; S.cycles.samples = 24; S.world = bpy.data.worlds.new('w'); S.world.light_settings.distance = .07 if pi == 'bas' else float(os.environ.get('AOD', .07)); S.render.bake.margin = 0; bpy.ops.object.bake(type='AO'); px = np.empty(1024 * 1024 * 4, 'f4'); im.pixels.foreach_get(px); ao = px.reshape(1024, 1024, 4)[::-1]; al = np.asarray(Image.fromarray((ao[..., 3] * 255).astype('u1')).resize((T, T), 0)) > 127; o = np.asarray(Image.fromarray(ao[..., 0]).resize((T, T), Image.BILINEAR)); al &= ~mAO; ombre = np.where(al, o, ombre); mAO |= al; print('ombre', o[al].mean().round(3), np.percentile(o[al], [1, 10, 50]).round(2), round(time.time() - t0, 1), 's')
np.savez(f'{out}/vu_{SORT}.npz', P=P, F=FF, low=D['low'], faces=D['faces'])
np.savez_compressed(f'{out}/depl_{SORT}.npz', **{k: v.astype('i4' if k.endswith('_v') else 'f4') for k, v in depl.items()})
G_ = lambda a, r: np.asarray(Image.fromarray(a.astype('f4')).filter(ImageFilter.BoxBlur(r)).filter(ImageFilter.BoxBlur(r)), 'f4') if 0 else np.stack([__import__('scipy.ndimage', fromlist=['x']).gaussian_filter(a, r)], 0)[0]
m = (POIDS > 0).reshape(T, T); N = SOM.reshape(T, T, 3); w = POIDS.reshape(T, T); CR = np.where(m, SOMC.reshape(T, T) / np.maximum(w, 1), 0); mc = m.copy()
for r in (1, 2, 4, 9): k = G_(mc * 1., r); v = (~mc) & (k > .02); CR[v] = (G_(CR * mc, r) / np.maximum(k, 1e-4))[v]; mc |= v
for r in (1, 2, 4, 9, 20):   # bouche les trous et prolonge les bords
    k = G_(m * 1., r); f = np.stack([G_(np.where(m, N[..., c] / np.maximum(w, 1), 0), r) for c in range(3)], -1) / np.maximum(k, 1e-4)[..., None]; v = (~m) & (k > .02); N[v] = f[v]; w[v] = 1; m |= v
zone = m; N = nrm(np.where(m[..., None], N / np.maximum(w, 1)[..., None], [0, 0, 1.])); pl = N[..., :2] / np.maximum(N[..., 2:], .2)
# le détail d'origine (coutures, poches, boutons) reste, sans ses faux plis mous
old = (lambda f: np.asarray(Image.open(f).convert('RGB').resize((T, T)), 'f4') / 255 * 2 - 1 if os.path.exists(f) and os.path.getsize(f) else np.tile(np.array([0, 0, 1], 'f4'), (T, T, 1)))(f'/tmp/drap/origine/hab_{hab}_n.webp'); so = 1.9 * old[..., :2] / np.maximum(old[..., 2:], .3); SC = float(os.environ.get('COUT', 14)); kz = G_(zone * 1., SC); hp = np.stack([so[..., c] - G_(so[..., c] * zone, SC) / np.maximum(kz, .05) for c in (0, 1)], -1); np.savez_compressed(f'{out}/relief_{SORT}.npz', pl=pl.astype('f2'), hp=hp.astype('f2'), so=so.astype('f2'), zone=zone, ombre=ombre.astype('f2'), mAO=mAO, creux=CR.astype('f2'))
print('pente des plis', np.percentile(np.linalg.norm(pl[zone], axis=1), [50, 90, 99]).round(2), 'détail', np.percentile(np.linalg.norm(hp[zone], axis=1), [50, 90, 99]).round(2), round(time.time() - t0, 1), 's')
