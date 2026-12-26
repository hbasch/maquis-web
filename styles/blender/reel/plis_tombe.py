# tombe.py <homme> <piece> <sortie> [cle=valeur…] : le tissu est taillé un peu trop long, jeté sur le corps qui se redresse, et il garde ses plis
# réglages retenus. Pantalons (n=52 pli=28 q=5 masse=.45 large=0 soi=1) : Robert plie=6 long=.055 hanche=22 hanche2=15 genou=40 genou2=38 ; Marcel plie=8 long=.065 hanche=16 hanche2=24 genou=36 genou2=46 ; Leon plie=5 long=.075 hanche=24 hanche2=18 genou=44 genou2=34.
# Hauts (tend=15 comp=15 cis=5 soi=0 large=0 q=5 n=46 pli=28) : Inconnu nivo=1 plie=4 masse=.3 long=.045 manche=.07 coude=20 coude2=10 ; Marcel nivo=2 gel=2 plie=16 masse=.55 long=.04 manche=.06 coude=15 coude2=5 ; Susz nivo=1 comp=20 cis=6 plie=12 masse=.35 long=.045 manche=.03 poig=3 coude=22 coude2=8 ; Weygand nivo=1 gel=1 plie=14 masse=.6 long=.03 manche=.06 coude=8 coude2=22 ; Leon nivo=1 gel=1 plie=14 masse=.6 long=.03 manche=.06 coude=18 coude2=12.
# Cuisson : casualsuit01 Inconnu,haut ; casualsuit02 Leon,bas Marcel,haut ; casualsuit03 Robert,bas Susz,haut,poignets ; casualsuit05 Marcel,bas Weygand,haut ; elegantsuit01 Leon,haut.
# Veste du joueur, version ample (26/12, voir plis_veste.py) : ourlet = part tenue au bas ; taille, ht, lt = longueur en trop aux reins, à quelle hauteur, sur quelle étendue ; omo = la même entre les omoplates ; tord, dos, avant = l'homme se tourne, se penche et tend les bras pendant la chute.
import sys, pickle, time, math, numpy as np, bpy
nom, piece, out = sys.argv[1:4]; O = {k: float(v) for k, v in (a.split('=') for a in sys.argv[4:])}; o = lambda k, d: O.get(k, d)
D = pickle.load(open('/tmp/drap/gens.pkl', 'rb'))[nom]; J, PA, ID, X0 = D['J'], D['PA'], D['ID'], D['X0']; NJ = len(J)
def rot(ax, a): ax = np.asarray(ax, float); ax /= np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def desc(k, j):
    while k >= 0:
        if k == j: return True
        k = PA[k]
    return False
def pose(t):   # t : liste (os, axe, degrés) appliquée du corps vers les bouts ; rend les rotations et les places des os
    R = np.tile(np.eye(3), (NJ, 1, 1))
    for os_, ax, a in t:
        M = rot(ax, math.radians(a))
        for k in range(NJ):
            if desc(k, ID[os_]): R[k] = M @ R[k]
    P = np.zeros((NJ, 3)); P[0] = J[0]
    for j in range(1, NJ): P[j] = P[PA[j]] + R[PA[j]] @ (J[j] - J[PA[j]])
    return R, P
def peau(V, W, q): R, P = q; return np.einsum('ij,jkl,il->ik', W, R, V) + W @ (P - np.einsum('jkl,jl->jk', R, J))
# les gestes : accroupi à moitié, bras pliés, puis debout, au repos
def geste(s):   # s : 0 plié, 1 debout
    k = 1 - s; f = lambda a, b: a + (b - a) * k
    h1, h2 = o('hanche', 34), o('hanche2', 24); g1, g2 = o('genou', 58), o('genou2', 46)
    L = [('legL', (1, 0, 0), -f(5, h1)), ('shinL', (1, 0, 0), f(9, g1)), ('footL', (1, 0, 0), -f(4, g1 - h1)), ('legR', (1, 0, 0), -f(1, h2)), ('shinR', (1, 0, 0), f(5, g2)), ('footR', (1, 0, 0), -f(4, g2 - h2))]
    b = o('bras', 32)
    L += [('armL', (0, 0, 1), -b), ('armR', (0, 0, 1), b), ('armL', (1, 0, 0), -f(4, 18 + o('avant', 0))), ('armR', (1, 0, 0), -f(0, 25 + o('avant', 0))), ('forL', (1, 0, 0), f(27, -o('coude', 40))), ('forR', (1, 0, 0), f(22, -o('coude2', 55))), ('spine', (1, 0, 0), f(1, 1 + o('dos', 0))), ('spine', (0, 1, 0), f(0, o('tord', 0)))]
    return pose(L)
V, F, A, W = D['parts'][piece][0]; UV = D['uvf'][piece][:len(F)]; W = W / W.sum(1, keepdims=True)
bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene; SC.render.fps = 24
def maille(n, V, F, col=True):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(v) for v in V], [], [list(f) for f in F]); ob = bpy.data.objects.new(n, me); SC.collection.objects.link(ob); return ob
nivo = int(o('nivo', 2))
def fin(V, simple=False):   # la même maille, plus fine ; coins de texture gardés
    ob = maille('t', V, F); uv = ob.data.uv_layers.new(name='u'); uv.data.foreach_set('uv', np.array([c for f in UV for c in f], 'f4').ravel()); m = ob.modifiers.new('s', 'SUBSURF'); m.levels = nivo; m.subdivision_type = 'SIMPLE' if simple else 'CATMULL_CLARK'; m.boundary_smooth = 'PRESERVE_CORNERS'; e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); FF = [list(p.vertices) for p in e.polygons]; u = np.empty(len(e.loops) * 2, 'f4'); e.uv_layers[0].data.foreach_get('uv', u); bpy.data.objects.remove(ob); return P.reshape(-1, 3), FF, u.reshape(-1, 2)
VH, FH, UH = fin(V); VS, _, _ = fin(V, True)   # lisse, et à plat sur la maille du jeu
def fins(a):   # une valeur par point, portée sur la maille fine
    r = []
    for i in range(0, a.shape[1], 3): b = np.zeros((len(V), 3)); b[:, :min(3, a.shape[1] - i)] = a[:, i:i + 3]; r.append(fin(b, True)[0])
    return np.concatenate(r, 1)[:, :a.shape[1]]
WH = np.clip(fins(W), 0, 1); WH /= WH.sum(1, keepdims=True); print('points', len(VH))
y = VH[:, 1]; top, bas_ = y.max(), y.min(); jl = J[ID['legL'], 1]; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def rangs(F, n, dep):   # nombre d'arêtes jusqu'aux points de départ
    E = np.array([(a, b) for f in F for a, b in zip(f, f[1:] + f[:1])]); r = np.full(n, 99.); r[dep] = 0
    for _ in range(24): a = np.minimum(r[E[:, 0]], r[E[:, 1]]) + 1; np.minimum.at(r, E[:, 0], a); np.minimum.at(r, E[:, 1], a)
    return r
_c = {}
for f in FH:
    for a, b in zip(f, f[1:] + f[:1]): k = (min(a, b), max(a, b)); _c[k] = _c.get(k, 0) + 1
BORD = np.unique([i for k, n in _c.items() if n == 1 for i in k]); print('bord', len(BORD)); cm = o('rang', 2 ** (nivo - 2))   # un rang = 1 cm au niveau 2 ; rang=1 pour une maille déjà deux fois plus fine, qu'on ne coupe qu'une fois (nivo=1)
REP = VH.copy(); pin = np.zeros(len(VH))
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
_e = np.array([(f[i], f[(i + 1) % len(f)]) for f in FH for i in range(len(f))]); _k, _l = connected_components(coo_matrix((np.ones(len(_e)), (_e[:, 0], _e[:, 1])), (len(VH),) * 2), directed=False); FIXE = _l != np.bincount(_l).argmax(); print('morceaux', _k, 'fixes', int(FIXE.sum()))
if piece == 'bas':
    lo = o('long', .08); la = o('large', .03); ge = J[ID['shinL'], 1]
    # le trop de longueur : un peu partout, davantage au genou et sur la chaussure
    yy = np.linspace(top, bas_, 400); ex = lo * (.55 + 1.0 * np.exp(-((yy - ge + .02) / .11) ** 2) + o('casse', 3.0) * ss(bas_ + .16, bas_ + .03, yy)) * ss(top - .04, top - .16, yy); L = np.concatenate([[0], np.cumsum((1 + (ex[1:] + ex[:-1]) / 2) * -np.diff(yy))]); REP[:, 1] = np.interp(-y, -yy, -(top - L) * 1.0) * -1
    for sg, q in ((1, 'L'), (-1, 'R')):
        m = (VH[:, 0] * sg > 0) & (y < jl); a = np.stack([np.interp(y[m], [J[ID[k + q], 1] for k in ('foot', 'shin', 'leg')], [J[ID[k + q], c] for k in ('foot', 'shin', 'leg')]) for c in (0, 2)], 1); d = VH[m][:, [0, 2]] - a; k = 1 + la * ss(jl, jl - .15, y[m]); REP[m, 0] = a[:, 0] + d[:, 0] * k; REP[m, 2] = a[:, 1] + d[:, 1] * k
    hb = BORD[y[BORD] > jl]; bb = BORD[y[BORD] < jl - .3]; pin = np.maximum(ss(4.5 * cm, 2.5 * cm, rangs(FH, len(VH), hb)), ss(2.6 * cm, 1.0 * cm, rangs(FH, len(VH), bb)))
if piece == 'haut':
    lo = o('long', .05); la = o('large', .02); lm = o('manche', .09); cou = J[ID['neck'], 1]; rg = rangs(FH, len(VH), BORD); WB = {q:WH[:, [ID[k + q] for k in ('arm', 'for', 'hand')]].sum(1) for q in 'LR'}; ce = J[ID['spine'], [0, 2]]
    # le buste : un peu plus long et plus large que le corps ; il retombe sur la ceinture
    BOUT = {}
    yy = np.linspace(top, bas_, 400); ex = lo * (.4 + 2.2 * ss(bas_ + .20, bas_ + .03, yy)) * ss(cou - .06, cou - .22, yy) + o('taille', 0) * np.exp(-((yy - bas_ - o('ht', .20)) / o('lt', .07)) ** 2) + o('omo', 0) * np.exp(-((yy - bas_ - .42) / .08) ** 2); L = np.concatenate([[0], np.cumsum((1 + (ex[1:] + ex[:-1]) / 2) * -np.diff(yy))]); ny = -np.interp(-y, -yy, L - top); k = 1 + la * ss(cou - .08, cou - .25, y); br = np.clip(WB['L'] + WB['R'], 0, 1); T0 = np.c_[ce[0] + (VH[:, 0] - ce[0]) * k, ny, ce[1] + (VH[:, 2] - ce[1]) * k]
    for sg, q in ((1, 'L'), (-1, 'R')):   # les manches : le trop de longueur se tasse au coude et au poignet
        a, b, c_ = [J[ID[n_ + q]] for n_ in ('arm', 'for', 'hand')]; l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c_ - b); u1, u2 = (b - a) / l1, (c_ - b) / l2; t1 = (VH - a) @ u1; t2 = (VH - b) @ u2; m = (WB[q] > .02) & (VH[:, 0] * sg > 0); t = np.where(t2 > 0, l1 + t2, np.minimum(t1, l1)); fin_ = t[m & (WB[q] > .9)].max(); g = np.linspace(-.1, l1 + l2 + .1, 500); fp = fin_ - o('poignet', 0); BOUT[sg] = (m, t, fin_); e = lm * (.35 + .6 * np.exp(-((g - l1) / .08) ** 2) + o('bout', 1.3) * ss(fp - .18, fp - .02, g)) * ss(.05, .18, g) * (ss(fp + .004, fp - .012, g) if o('poignet', 0) else 1); D_ = np.concatenate([[0], np.cumsum((e[1:] + e[:-1]) / 2 * np.diff(g))]); d_ = np.interp(t, g, D_); de = np.minimum(d_, np.interp(l1, g, D_))[:, None] * u1 + np.maximum(d_ - np.interp(l1, g, D_), 0)[:, None] * u2; REP[m] = 0; T0[m] = (T0[m] - VH[m]) * (1 - ss(.0, .5, WB[q][m]))[:, None] + VH[m] + de[m] * ss(.05, .60, WB[q][m])[:, None]
    REP = T0; loin = np.maximum(np.abs(VH[:, 0]), 0); bw = BORD[(y[BORD] < J[ID['spine'], 1] + .12) & (br[BORD] < .5)]; bm = BORD[br[BORD] > .9]
    pin = np.maximum.reduce([o('ourlet', 1) * ss(3.0 * cm, 1.2 * cm, rangs(FH, len(VH), bw)), ss(2.6 * cm * o('poig', 1), 1.2 * cm * o('poig', 1), rangs(FH, len(VH), bm)), ss(cou - .055, cou - .025, y) * (br < .5)]); fr = BORD[(y[BORD] >= J[ID['spine'], 1] + .12) & (br[BORD] < .5)]; pin = np.maximum(pin, ss(2.6 * cm, .8 * cm, rangs(FH, len(VH), fr)) * o('devant', 1)) if len(fr) else pin; print('tenus', int((pin > .5).sum()), 'ceinture', len(bw), 'poignets', len(bm), 'devant', len(fr))
    if o('ceint', 0): pin = np.maximum(pin, ss(o('ceint', 0) + .02, o('ceint', 0), y) * (br < .5))   # rentrée dans le pantalon : la ceinture la serre à cette hauteur, le trop de tissu bouffe au-dessus
    if o('poignet', 0):   # la manche de Paulo est retroussée au-dedans sur 18 cm : son bord est caché, bien plus haut que le poignet. On tient cette doublure et la manchette entière, le reste tombe
        rk = rangs(FH, len(VH), bm)
        for m, t, f_ in BOUT.values(): rf = np.median(rk[m & (t > f_ - .008)]); dbl = m & (rk < rf); pin = np.maximum(pin, np.where(dbl, 1, ss(o('poignet', 0) + .018, o('poignet', 0), f_ - t) * m)); print('doublure', int(dbl.sum()), 'rang du pli', rf)
if piece == 'haut' and o('gel', 0):   # 1 : le devant d'une veste (revers, poches) reste taillé ; 2 : la poitrine d'un pull ne plisse pas, ni le haut de son dos ; 3 : la poitrine seule
    z0 = J[ID['spine'], 2]; q_ = ss(.35, .12, br) * (ss(z0 - .035, z0 + .01, VH[:, 2]) if o('gel', 0) == 1 else ss(cou - .36, cou - .27, y) if o('gel', 0) == 2 else ss(z0 + .02, z0 + .07, VH[:, 2]) * ss(cou - .33, cou - .24, y) * ss(.17, .12, np.abs(VH[:, 0]))); pin = np.maximum(pin, q_); REP = REP + (VH - REP) * q_[:, None]
if piece == 'haut' and o('bret', 0):   # les bretelles plaquent la chemise : sous elles le tissu reste contre le corps, il bouffe de part et d'autre
    from scipy.spatial import cKDTree; S_ = [np.asarray(q[0], float).reshape(-1, 4, 3).mean(1) for q in D['parts']['cuir'] if len(q[0]) in (256, 48)]; S_ = np.concatenate([np.stack([np.interp(np.linspace(0, len(c) - 1, len(c) * 5), np.arange(len(c)), c[:, k]) for k in range(3)], 1) for c in S_]); q_ = o('bret', 0) * ss(.030, .014, cKDTree(S_).query(VH)[0]); pin = np.maximum(pin, q_); REP = REP + (VH - REP) * q_[:, None]; print('sous les bretelles', int((q_ > .5).sum()))
pin[FIXE] = 1; REP[FIXE] = VH[FIXE]
N = int(o('n', 80)); pli = int(o('pli', 36)); pas = 3; cles = list(range(1, pli + pas + 1, pas))
def anime(ob, V, W, V0=None):   # V0 : la forme de départ
    ob.shape_key_add(name='Basis'); s = [min(1, max(0, (f - 4) / (pli - 4))) for f in cles]; s = [x * x * (3 - 2 * x) for x in s]
    for i, f in enumerate(cles):
        k = ob.shape_key_add(name=f'p{i}'); k.data.foreach_set('co', peau(V if i or V0 is None else V0, W, geste(s[i])).astype('f4').ravel())
        for g, v in ((f - pas, 0), (f, 1), (f + pas, 0 if i < len(cles) - 1 else 1)): k.value = v; k.keyframe_insert('value', frame=g)
        if i == 0: k.value = 1; k.keyframe_insert('value', frame=f - pas)
    for fc in ob.data.shape_keys.animation_data.action.layers[0].strips[0].channelbags[0].fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
# corps et chaussures : ce que le tissu touche
c = D['corps']; ids = np.unique([i for f in c for i in f]); mp = {i: k for k, i in enumerate(ids)}; WX = D['WX'][ids]; WX = WX / WX.sum(1, keepdims=True); XC = X0[ids].copy(); FC = [[mp[i] for i in f] for f in c]; nn = np.zeros_like(XC)
for f in FC: nn[f] += np.cross(XC[f[2]] - XC[f[0]], XC[f[-1]] - XC[f[1]])
nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9; ep_ = np.minimum(np.linalg.norm(XC - J[ID['armL']], axis=1), np.linalg.norm(XC - J[ID['armR']], axis=1)); XC -= nn * ((.004 + .008 * ss(jl - .10, jl + .02, XC[:, 1])) if piece == 'bas' else (o('rentre', .009) + .020 * ss(.17, .06, ep_)))[:, None]
if piece == 'haut' and o('dedans', 0):   # un pull taillé près du corps entre par endroits dans la poitrine : le tissu y resterait pris. On rentre le corps d'autant, en douceur
    from scipy.spatial import cKDTree; Fq = np.array([f if len(f) == 4 else f + f[-1:] for f in FH]); nv = np.zeros_like(VH); fn = np.cross(VH[Fq[:, 2]] - VH[Fq[:, 0]], VH[Fq[:, 3]] - VH[Fq[:, 1]]); [np.add.at(nv, Fq[:, k], fn) for k in range(4)]; nv /= np.linalg.norm(nv, axis=1, keepdims=True) + 1e-12
    d_, i_ = cKDTree(VH).query(XC); h_ = ((XC - VH[i_]) * nv[i_]).sum(1); p_ = np.where(d_ < .07, np.maximum(0, h_ + o('dedans', 0)), 0) * ss(.09, .16, np.minimum(np.linalg.norm(XC - J[ID['handL']], axis=1), np.linalg.norm(XC - J[ID['handR']], axis=1))); E_ = np.array([(f[k], f[(k + 1) % len(f)]) for f in FC for k in range(len(f))]); q_ = np.bincount(E_.ravel(), minlength=len(XC)); q0 = p_.copy()
    for _ in range(6): p_ = np.maximum(q0, (np.bincount(E_[:, 0], p_[E_[:, 1]], len(XC)) + np.bincount(E_[:, 1], p_[E_[:, 0]], len(XC))) / np.maximum(q_, 1))
    XC = XC - nv[i_] * p_[:, None]; print('corps rentré :', int((q0 > 0).sum()), 'points, au plus', round(float(q0.max()) * 1000), 'mm')
co = maille('corps', XC, FC); anime(co, XC, WX)
obs = [co]
if piece == 'bas':
    for V_, F_, A_, W_ in D['parts']['cuir']:
        if len(V_) == 510: b = maille('soulier', V_, F_); anime(b, V_, W_); obs.append(b)
for b in obs: b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = .003; b.collision.cloth_friction = o('frotte', 12); b.collision.use_culling = False
# Blender 5.3 ne tient pas compte de la forme de repos (rest_shape_key) : mesuré, la largeur en trop n'était pas dans le résultat. Avec ample=1, le tissu PART donc de sa forme trop grande, puis ce qui le tient le ramène au corps en trois images : le trop reste, et fait des plis
ample = o('ample', 0); dr = maille('drap', VH, FH); anime(dr, VH, WH, REP if ample else None); k = dr.shape_key_add(name='repos'); k.data.foreach_set('co', REP.astype('f4').ravel()); k.value = 0
g = dr.vertex_groups.new(name='pin'); [g.add([int(i)], float(pin[i]), 'ADD') for i in np.where(pin > .001)[0]]
m = dr.modifiers.new('drap', 'CLOTH'); s = m.settings; s.quality = int(o('q', 6)); s.mass = o('masse', .3); s.vertex_group_mass = 'pin'; s.pin_stiffness = 5; s.rest_shape_key = k; s.tension_stiffness = o('tend', 25); s.compression_stiffness = o('comp', 25); s.shear_stiffness = o('cis', 8); s.bending_stiffness = o('plie', 1.2); s.bending_damping = .6; s.tension_damping = s.compression_damping = 8; s.shear_damping = 5; s.air_damping = 1.5
m.collision_settings.distance_min = .003; m.collision_settings.collision_quality = int(o('qc', 3)); m.collision_settings.use_self_collision = bool(o('soi', 0)); m.collision_settings.self_distance_min = .003; m.point_cache.frame_start = 1; m.point_cache.frame_end = N; SC.frame_end = N
t = time.time(); trace = []
for f in range(1, N + 1):
    SC.frame_set(f)
    if f in (1, pli // 2, pli, N - 10, N): e = dr.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3, 'f4'); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3).copy(); trace.append((f, P)); print('image', f, round(time.time() - t, 1), 's', P.min(0).round(2), P.max(0).round(2), flush=True)
q = geste(1.); print('bouge encore', np.linalg.norm(trace[-1][1] - trace[-2][1], axis=1).max())
np.savez(out, fixe=FIXE, P=trace[-1][1], F=np.array(FH), UV=UH, base=peau(VS, WH, q), lisse=peau(VH, WH, q), V=V, W=W, corps=np.array([v.co for v in co.data.vertices]), debut=trace[0][1], milieu=trace[1][1], faces=np.array([f if len(f) == 4 else f + f[-1:] for f in F]), low=peau(V, W, q), UVL=np.array([[c for c in u] + ([u[-1]] if len(u) == 3 else []) for u in UV]), R=q[0], Pj=q[1], J=J, nivo=nivo); print('fini', round(time.time() - t, 1))
