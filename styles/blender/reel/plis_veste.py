# plis_veste.py <hommes_jeu.glb> [Nom_haut] : la veste du joueur, qu'on a sous les yeux toute la partie, et les pulls de Marcel et d'Émile, avec les plis d'un drap qui a vécu.
# Le dos de la veste était lisse : le tissu n'avait que trois centimètres de trop, tenus par l'ourlet. Il est retombé avec plis_tombe.py, plus ample, plus long à la taille, après que l'homme s'est penché, tourné et a tendu les bras :
#   plis_tombe.py Weygand haut veste.npz nivo=2 tend=20 comp=4 cis=2 plie=1 masse=.5 soi=0 q=5 n=50 pli=28 gel=1 coude=8 coude2=22 manche=.06 dos=25 ourlet=.4 long=.02 lt=.10 large=.18 taille=.06 omo=.10 tord=-14 avant=30
#   FIN=1 LISSE=9 FER=12 SEUIL=.45 AMP=1.8 MAILLE=14 AOD=.10 plis_cuit.py casualsuit05 <dossier> m_bas.npz,bas veste.npz,haut : l'image garde les petits plis, fin_casualsuit05.npz la maille (data/veste.npz).
# Les pulls étaient des tubes, coudes pointus, manches de baudruche. D'après la photo de Robert et Boby au camp C3 : une laine lourde, qui retombe sur la ceinture. Le corps traversait la laine en bougeant et y laissait deux anneaux : qc=8, une collision plus fine.
#   plis_tombe.py Marcel haut p11.npz nivo=2 q=5 n=54 pli=28 tend=15 comp=8 cis=3 soi=0 gel=0 dedans=.010 qc=8 plie=36 masse=.8 long=.035 taille=.18 ht=.10 lt=.055 large=.15 manche=.10 coude=10 coude2=18 avant=4 tord=-8 dos=6
#   FIN=1 LISSE=9 FER=12 SEUIL=.45 AMP=1.7 MAILLE=14 AOD=.10 plis_cuit.py casualsuit02 <dossier> l_bas.npz,bas p11.npz,haut, puis plis_pull.py <dossier>/fin_casualsuit02.npz : data/pull_Marcel.npz et les mêmes plis sur le corps d'Émile, data/pull_Boby.npz.
#   MAILLE plus petit que 14, ou LISSE plus petit que 9 : la maille se replie sur elle-même, on voit des trous noirs dans le jeu.
# Puis SANS=<masque.npz> CREUX=1 NOIR=.55 plis_compose.py <habit> <dossier>. Sans creuser les plis ni assombrir leur fond, la lumière douce de la neige les efface.
# Ici les grands plis passent dans la maille, affinée une fois. Les retouches faites depuis (aisselles, poids, couleurs) sont gardées. Corrigé sur place, une seule fois par habit (le fichier s'en souvient). Après ourlet.py : la veste, genoux.py, puis les deux pulls.
# Pour juger sans ouvrir le jeu : voir_habit.py.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
ICI = os.path.dirname(os.path.abspath(__file__)); NOM = sys.argv[2] if len(sys.argv) > 2 else 'Weygand_haut'; VESTE = NOM == 'Weygand_haut'; CLE = 'veste' if VESTE else 'plis_' + NOM; g = Glb(sys.argv[1]); D = np.load(os.environ.get('PLIS', f"{ICI}/../data/{'veste' if VESTE else 'pull_' + NOM[:-5]}.npz"))
# SERRE : la part du gonflement qu'on ôte à une manche, la laine pend ; MINCE : la manche plus près de l'os ; AISS, AY : le rayon et la profondeur sous l'épaule où l'on garde la forme d'avant ; AVANT : la poche de poitrine en est exclue ; DOUX : tours d'adoucissement des poids
R = dict(SERRE=0, MINCE=0, AISS=.20, AY=.11, AVANT='.03,.09', DOUX=3) if VESTE else dict(SERRE=.6, MINCE=.13, AISS=.17, AY=.075, AVANT='', DOUX=6); R = {k: type(v)(os.environ.get(k, v)) for k, v in R.items()}; SERRE, MINCE, AISS = R['SERRE'], R['MINCE'], R['AISS']
if g.J.get('extras', {}).get(CLE): sys.exit(NOM + ' : déjà fait')
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def normales(P, F):   # par angle, comme Blender
    n = np.zeros_like(P)
    for k in range(4): a, b, c = P[F[:, k]], P[F[:, (k + 1) % 4]], P[F[:, k - 1]]; u, v = nrm(b - a), nrm(c - a); np.add.at(n, F[:, k], nrm(np.cross(b - a, c - a)) * np.arccos(np.clip((u * v).sum(1), -1, 1))[:, None])
    return nrm(n)
V, F, V1, F1, r1, avant = (D[k].astype(float if D[k].dtype.kind == 'f' else int) for k in ('V', 'F', 'V1', 'F1', 'r1', 'avant')); UV, uv1 = D['UV'].astype(float), D['uv1'].astype(float); n0 = len(V)
A, P, T = g.maille(NOM); coins = np.c_[F.ravel(), UV.reshape(-1, 2)]; uv = A['TEXCOORD_0'] / 65535.
# le col roulé et la ceinture d'un pull sont des pièces rapportées, sans place dans l'image : elles restent comme elles sont
from scipy.spatial import cKDTree
sien = cKDTree(np.c_[coins[:, 1], 1 - coins[:, 2]]).query(uv)[0] < .004; AN = {k: v[~sien] for k, v in A.items()}; PN = P[~sien]; TN = (np.cumsum(~sien) - 1)[T[(~sien[T]).all(1)]]; A = {k: v[sien] for k, v in A.items()}; P = P[sien]; T = (np.cumsum(sien) - 1)[T[sien[T].all(1)]]; uv = uv[sien]
tri3 = sum(len(set(f)) == 3 for f in F.tolist()); assert len(T) == 2 * len(F) - tri3, (len(T), 2 * len(F) - tri3, 'un autre habit')
# chaque point du fichier : son point d'origine, reconnu à sa place dans l'image et au corps
orig = np.zeros(len(P), int)
for i in range(len(P)): d = np.abs(coins[:, 1] - uv[i, 0]) + np.abs(1 - coins[:, 2] - uv[i, 1]); c = coins[d < d.min() + .0015, 0].astype(int); orig[i] = c[np.argmin(((avant[c] - P[i]) ** 2).sum(1))]
ec = np.linalg.norm(P - avant[orig], axis=1); print('points', len(P), 'retrouvés', len(np.unique(orig)), 'sur', n0, 'écart', ec.max().round(4)); assert ec.max() < .03
def range_(a): s = np.zeros((n0, a.shape[1])); k = np.zeros(n0); np.add.at(s, orig, a); np.add.at(k, orig, 1); return s / np.maximum(k, 1)[:, None], k > 0
# les points de la maille fine : ceux d'avant, puis les milieux ; ce que chacun doit à ceux d'avant
part = np.zeros((len(V1), n0), 'f4'); part[np.arange(n0), np.arange(n0)] = 1
E = np.unique(np.sort(np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; C = np.array([[*dict.fromkeys(f)] + [-1] * (4 - len(set(f))) for f in F.tolist()]); k3 = (C < 0).any(1)
mil = np.concatenate([V[E].mean(1), np.where(k3[:, None], V[np.maximum(C, 0)][:, :3].mean(1), V[np.maximum(C, 0)].mean(1))]); d, ou = cKDTree(mil).query(V1[n0:]); assert d.max() < 1e-4, d.max()
for i, m in enumerate(ou):
    if m < len(E): part[n0 + i, E[m]] = .5
    else: c = C[m - len(E)]; c = c[c >= 0]; part[n0 + i, c] = 1 / len(c)
# les plis, dans le repère de chaque point ; le tissu est tombé plus près du corps : on garde les plis, pas l'amaigrissement
N1 = normales(V1, F1); dep = r1 - V1; l = (dep * N1).sum(1); e = np.concatenate([F1[:, [i, (i + 1) % 4]] for i in range(4)]); q = np.bincount(e.ravel(), minlength=len(V1)).astype(float)
for _ in range(64): l = .4 * l + .6 * (np.bincount(e[:, 0], l[e[:, 1]], len(l)) + np.bincount(e[:, 1], l[e[:, 0]], len(l))) / q
neuf = V1 + dep - N1 * np.minimum(l, 0)[:, None];
if SERRE: W_ = np.zeros((len(P), 256)); np.add.at(W_, (np.arange(len(P))[:, None], A['_SI'].astype(int)), A['_SW'].astype(float)); W_, _ = range_(W_); wa = (part @ W_); wa = np.clip(wa[:, [6, 7, 12, 13]].sum(1) / wa.sum(1) * 1.4, 0, 1); neuf -= N1 * (SERRE * wa * np.maximum(l, 0))[:, None]
if MINCE:   # une manche plus près du bras : autour de l'os, lu au milieu des points qu'il porte
    ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); w_ = part @ W_; w_ /= w_.sum(1, keepdims=True)
    for b0, b1, b2 in ((6, 7, 8), (12, 13, 14)):
        p0, p1, p2 = D['J'][[b0, b1, b2]].astype(float); k_ = ss(.30, .70, w_[:, [b0, b1, b2]].sum(1)); l1 = np.linalg.norm(p1 - p0); u1 = (p1 - p0) / l1; u2 = (p2 - p1) / np.linalg.norm(p2 - p1); t1 = (neuf - p0) @ u1; t2 = (neuf - p1) @ u2; sous = t2 > 0; pied = np.where(sous[:, None], p1 + t2[:, None] * u2, p0 + np.minimum(t1, l1)[:, None] * u1); neuf = neuf - (neuf - pied) * (MINCE * k_ * ss(.08, .42, t1 / l1) * (1 - ss(.02, .14, t2)))[:, None]
if AISS:   # sous le bras, le tissu se tasse quand le bras retombe : un pli déjà creusé s'y retourne et montre son envers. On y garde la forme d'avant, qui se tasse bien
    garde = np.zeros(len(V1)); s_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    for b0, b1, cl in ((6, 7, 5), (12, 13, 11)):
        p0, p1 = D['J'][[b0, b1]].astype(float); u = (p1 - p0) / np.linalg.norm(p1 - p0); cote = np.sign(p0[0]); bas = np.array([0, -1., 0]); bas -= u * (bas @ u); bas /= np.linalg.norm(bas); c = p0 + u * .035 + bas * R['AY']; d_ = np.linalg.norm(V1 - c, axis=1); garde = np.maximum(garde, (1 - s_(AISS * .45, AISS, d_)))
    if R['AVANT']: z0, z1 = map(float, R['AVANT'].split(',')); garde *= 1 - s_(z0, z1, V1[:, 2])   # la poche de poitrine garde ses plis
    neuf = V1 + (neuf - V1) * (1 - garde)[:, None]; print('aisselles gardées :', int((garde > .5).sum()), 'points')
    if os.environ.get('SANS'):   # la même place dans l'image : plis_compose.py y efface le relief (SANS=<ce fichier>)
        from PIL import Image, ImageDraw; from scipy.ndimage import gaussian_filter; T_ = 2048; im = Image.new('L', (T_, T_)); dr = ImageDraw.Draw(im); [dr.polygon([(u * T_, (1 - v) * T_) for u, v in uv1[i].reshape(-1, 2)], fill=int(255 * garde[F1[i]].mean())) for i in range(len(F1))]; from scipy.ndimage import grey_dilation; m_ = grey_dilation(np.asarray(im), size=25).astype('f4'); np.savez_compressed(os.environ['SANS'], m=np.round(gaussian_filter(m_, 9)).astype('u1'))
off, vu = range_(P - avant[orig]); assert vu.all() or print('points sans image :', int((~vu).sum())) is None; X = neuf + part @ off
# les retouches des normales, des couleurs et des poids suivent
F0 = F; No, _ = range_(A['NORMAL'].astype(float) / 127); dn = nrm(No) - normales(avant + off, F0); dn[~vu] = 0; N = nrm(normales(X, F1) + part @ dn); col, _ = range_(A['COLOR_0'].astype(float)); col[~vu] = 255; W = np.zeros((len(P), 256)); np.add.at(W, (np.arange(len(P))[:, None], A['_SI'].astype(int)), A['_SW'].astype(float)); W, _ = range_(W)
for v in np.where(~vu)[0]: W[v] = W[np.argmin(((avant + (~vu)[:, None] * 9 - avant[v]) ** 2).sum(1))]
W1 = part @ W
if R['DOUX']:   # le coude et l'épaule plient sur quelques centimètres de plus : les poids de la maille fine sont adoucis, sauf au bord
    c_ = {}; [c_.__setitem__(k, c_.get(k, 0) + 1) for k in map(tuple, np.sort(e, 1).tolist()) if k[0] != k[1]]; libre = np.ones(len(V1)); libre[[i for k, n in c_.items() if n == 1 for i in k]] = 0
    for _ in range(R['DOUX']): v_ = np.zeros_like(W1); np.add.at(v_, e[:, 0], W1[e[:, 1]]); np.add.at(v_, e[:, 1], W1[e[:, 0]]); W1 = W1 + .5 * libre[:, None] * (v_ / q[:, None] - W1)
o4 = np.argsort(-W1, 1)[:, :4]; w4 = np.take_along_axis(W1, o4, 1); w4 = np.round(w4 / w4.sum(1, keepdims=True) * 255).astype(int); w4[:, 0] += 255 - w4.sum(1); o4[w4 == 0] = 0
# un point par place dans l'image
cle = np.c_[F1.reshape(-1), np.round(uv1.reshape(-1, 2) * 8192).astype(int)]; u, prem, inv = np.unique(cle, axis=0, return_index=True, return_inverse=True); inv = inv.ravel().reshape(-1, 4); s = u[:, 0]; u2 = uv1.reshape(-1, 2)[prem]; tri = np.concatenate([inv[:, [0, 1, 2]], inv[:, [0, 2, 3]]]); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
sens = np.sign((np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]) * A['NORMAL'][T[:, 0]]).sum(1).mean()); sens1 = np.sign((np.cross(X[s][tri[:, 1]] - X[s][tri[:, 0]], X[s][tri[:, 2]] - X[s][tri[:, 0]]) * N[s][tri[:, 0]]).sum(1).mean()); tri = tri if sens == sens1 else tri[:, ::-1]
fin = {'POSITION': None, 'NORMAL': np.round(N[s] * 127).astype('i1'), 'TEXCOORD_0': np.round(np.c_[u2[:, 0], 1 - u2[:, 1]] * 65535).clip(0, 65535).astype('<u2'), 'COLOR_0': np.round((part @ col)[s]).clip(0, 255).astype('u1'), '_SI': o4[s].astype('u1'), '_SW': w4[s].astype('u1')}
if len(PN):   # les pièces rapportées, à la suite
    tri = np.concatenate([tri, TN + len(s)]); fin = {k: v if v is None else np.concatenate([v, AN[k].astype(v.dtype)]) for k, v in fin.items()}
m, nd = g._m(NOM); Y = np.concatenate([X[s], PN]); O = (Y.min(0) + Y.max(0)) / 2; S = float((Y.max(0) - Y.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); p = m['primitives'][0]; genre = {k: g.J['accessors'][i] for k, i in p['attributes'].items()}; fin['POSITION'] = np.round((Y - O) / S * 32767).astype('<i2')
p['attributes'] = {k: g._ajoute(fin[k], 34962, genre[k]['type'], bool(genre[k].get('normalized'))) for k in p['attributes']}; p['indices'] = g._ajoute(tri.reshape(-1).astype('<u2'), 34963, 'SCALAR'); g.J.setdefault('extras', {})[CLE] = 1; g.sauve(sys.argv[1])
print(NOM, ':', len(P) + len(PN), '->', len(s) + len(PN), 'points,', len(T) + len(TN), '->', len(tri), 'triangles ; pli le plus fort', np.linalg.norm(X[:n0] - avant - off, axis=1).max().round(3), 'm')
