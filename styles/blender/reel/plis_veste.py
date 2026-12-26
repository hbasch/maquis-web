# plis_veste.py <hommes_jeu.glb> [Nom_haut] : la veste du joueur, qu'on a sous les yeux toute la partie, celle de Gaspard, les pulls de Marcel et d'Émile et les chemises de Paulo, Baptiste et Léon, avec les plis d'un drap qui a vécu.
# LE TISSU EN TROP : plis_tombe.py taille l'habit trop large et trop long. Blender ne tenait pas compte de cette ampleur (voir `ample`), et les dos restaient lisses ; avec ample=1 le tissu part de sa grande forme, ce qui le tient (col, ceinture, manchettes) le ramène au corps, et le trop fait de vrais plis.
# La veste, retombée après que l'homme s'est penché, tourné et a tendu les bras :
#   plis_tombe.py Weygand haut w2.npz nivo=2 ample=1 tend=20 comp=15 cis=4 soi=0 q=5 qc=8 n=54 pli=28 gel=1 coude=8 coude2=22 dos=18 ourlet=.4 tord=-14 avant=20 plie=16 masse=.65 large=.08 long=.015 taille=.16 ht=.16 lt=.07 omo=.06 manche=.08
#   FIN=1 TIENT=1 LISSE=9 FER=12 SEUIL=.45 AMP=1.5 MAILLE=12 AOD=.10 plis_cuit.py casualsuit05 <dossier> m_bas.npz,bas w2.npz,haut : l'image garde les petits plis, fin_casualsuit05.npz la maille ; plis_pull.py <dossier>/fin_casualsuit05.npz <dossier> Weygand en fait data/veste.npz.
# La chemise de Paulo, une toile légère rentrée dans le pantalon : la ceinture la serre à 1,095 m (ceint), le trop bouffe au-dessus ; les manchettes ne plissent pas (poignet).
#   plis_tombe.py Susz haut i2.npz nivo=2 ample=1 tend=20 comp=15 cis=3 soi=0 q=5 qc=8 n=54 pli=28 gel=0 dedans=.006 poignet=.055 ceint=1.095 plie=6 masse=.45 long=.03 taille=.25 ht=.19 lt=.06 large=.11 manche=.12 bout=1.3 coude=16 coude2=14 avant=8 tord=8 dos=12
#   les mêmes réglages de cuisson, AMP=1.3, casualsuit03, r_bas.npz,bas i2.npz,haut,poignets ; plis_pull.py <dossier>/fin_casualsuit03.npz <dossier> Susz : data/pull_Susz.npz.
# Les chemises de Léon et de Baptiste, et la veste de Gaspard. Leurs mailles sont déjà fines (carreaux de moins de 1,5 cm) : nivo=1 rang=1 les laisse telles quelles, FIN=2 ne fait que déplacer leurs points. bret : le tissu tenu sous les bretelles.
#   plis_tombe.py Inconnu haut n1.npz nivo=1 rang=1 ample=1 tend=20 comp=15 cis=3 soi=0 q=5 qc=8 n=54 pli=28 gel=0 dedans=.006 poignet=.055 ceint=1.066 plie=6 masse=.45 long=.03 taille=.25 ht=.12 lt=.06 large=.10 manche=.12 bout=1.2 coude=18 coude2=12 avant=8 tord=-8 dos=12
#   plis_tombe.py Robert haut r1.npz nivo=1 rang=1 ample=1 tend=20 comp=15 cis=3 soi=0 q=5 qc=8 n=54 pli=28 gel=0 dedans=.006 bret=.9 poignet=.045 ceint=1.043 plie=6 masse=.45 long=.03 taille=.25 ht=.10 lt=.06 large=.11 manche=.10 bout=1.1 coude=18 coude2=12 avant=4 tord=8 dos=8
#   SORT=casualsuit01 (Baptiste : casualsuit01_b) COUT=4 FIN=2 TIENT=1 LISSE=9 FER=12 SEUIL=.45 AMP=1.3 MAILLE=12 AOD=.10 plis_cuit.py casualsuit01 <dossier> <chute>.npz,haut ; plis_pull.py <dossier>/fin_<SORT>.npz <dossier> <Nom> ; PLAT=1 SORT=… SANS=… CREUX=.6 NOIR=.65 plis_compose.py casualsuit01 <dossier>
#   PLAT=1 : MakeHuman avait peint dans cette image de faux plis et des taches sombres ; au feu, la chemise claire de Baptiste avait l'air camouflée. On n'en garde que les coutures et les boutons.
#   plis_tombe.py Leon haut l3.npz nivo=1 rang=1 ample=1 tend=20 comp=15 cis=4 soi=0 q=5 qc=8 n=54 pli=28 gel=1 ourlet=.6 plie=18 masse=.60 large=.09 long=.012 taille=.09 ht=.26 lt=.07 omo=.04 manche=.06 bout=1.0 coude=10 coude2=18 dos=9 tord=-10 avant=2
#   FIN=2 TIENT=1 LISSE=9 FER=12 SEUIL=.45 AMP=1.4 MAILLE=12 AOD=.10 plis_cuit.py elegantsuit01 <dossier> l3.npz,haut ; SANS=… CREUX=.55 NOIR=.70 plis_compose.py elegantsuit01 <dossier>
# Les pulls étaient des tubes, coudes pointus, manches de baudruche. D'après la photo de Robert et Boby au camp C3 : une laine lourde, qui retombe sur la ceinture. Le corps traversait la laine en bougeant et y laissait deux anneaux : qc=8, une collision plus fine.
#   plis_tombe.py Marcel haut p11.npz nivo=2 q=5 n=54 pli=28 tend=15 comp=8 cis=3 soi=0 gel=0 dedans=.010 qc=8 plie=36 masse=.8 long=.035 taille=.18 ht=.10 lt=.055 large=.15 manche=.10 coude=10 coude2=18 avant=4 tord=-8 dos=6
#   FIN=1 LISSE=9 FER=12 SEUIL=.45 AMP=1.7 MAILLE=14 AOD=.10 plis_cuit.py casualsuit02 <dossier> l_bas.npz,bas p11.npz,haut, puis plis_pull.py <dossier>/fin_casualsuit02.npz : data/pull_Marcel.npz et les mêmes plis sur le corps d'Émile, data/pull_Boby.npz.
#   MAILLE plus petit que 12, ou LISSE plus petit que 9 : la maille se replie sur elle-même, on voit des trous noirs dans le jeu.
# Puis SANS=<masque.npz> CREUX=… NOIR=… plis_compose.py <habit> <dossier> (veste .55 et .70, chemise .6 et .65 puis habits_taches.py, pulls 1 et .55). Sans creuser les plis ni assombrir leur fond, la lumière douce de la neige les efface ; trop, on lit des taches de suie.
# Ici les grands plis passent dans la maille, affinée une fois. Les retouches faites depuis (aisselles, poids, couleurs) sont gardées. Corrigé sur place, une seule fois par habit (le fichier s'en souvient). Après ourlet.py : la veste, genoux.py, puis Marcel_haut, Boby_haut, Susz_haut, Inconnu_haut, Robert_haut, Leon_haut, et enfin sangles.py.
# Pour juger sans ouvrir le jeu : voir_habit.py.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
ICI = os.path.dirname(os.path.abspath(__file__)); NOM = sys.argv[2] if len(sys.argv) > 2 else 'Weygand_haut'; VESTE = NOM == 'Weygand_haut'; CLE = 'veste' if VESTE else 'plis_' + NOM; g = Glb(sys.argv[1]); D = np.load(os.environ.get('PLIS', f"{ICI}/../data/{'veste' if VESTE else 'pull_' + NOM[:-5]}.npz"))
# SERRE : la part du gonflement qu'on ôte à une manche, la laine pend ; DOS : la part de forme d'avant gardée entre les épaules, une chemise pend des omoplates et ne bouffe qu'en bas ; MINCE : la manche plus près de l'os ; AISS, AY : le rayon et la profondeur sous l'épaule où l'on garde la forme d'avant ; AVANT : la poche de poitrine en est exclue ; POING : la hauteur de manchette qui garde sa forme d'avant, bien plate ; COUDE : le rayon autour du coude où l'on repasse le tissu, MakeHuman avait modelé une entaille dans la manche de Gaspard ; DOUX : tours d'adoucissement des poids
R = dict(SERRE=0, MINCE=0, AISS=.20, AY=.11, AVANT='.03,.09', DOUX=3, POCHE=0., TAILLE=0.) if VESTE else dict(SERRE=.3, MINCE=0., AISS=.20, AY=.09, AVANT='', DOUX=6, POCHE=.05, TAILLE=1.095) if NOM == 'Susz_haut' else dict(SERRE=.3, MINCE=0., AISS=.20, AY=.09, AVANT='', DOUX=3, POCHE=.05, TAILLE=1.066, DOS=.6, POING=.06, COUDE=.11) if NOM == 'Inconnu_haut' else dict(SERRE=.3, MINCE=0., AISS=.20, AY=.09, AVANT='', DOUX=3, POCHE=.05, TAILLE=1.043) if NOM == 'Robert_haut' else dict(SERRE=0, MINCE=0., AISS=.22, AY=.04, AVANT='', DOUX=3, POCHE=0., TAILLE=0., COUDE=.085) if NOM == 'Leon_haut' else dict(SERRE=.6, MINCE=.13, AISS=.17, AY=.075, AVANT='', DOUX=6, POCHE=0., TAILLE=0.); R = {'DOS': 0., 'POING': 0., 'COUDE': 0., **R}; R = {k: type(v)(os.environ.get(k, v)) for k, v in R.items()}; SERRE, MINCE, AISS = R['SERRE'], R['MINCE'], R['AISS']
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
sien = cKDTree(np.c_[coins[:, 1], 1 - coins[:, 2]]).query(uv)[0] < (.02 if NOM == 'Robert_haut' else .004); AN = {k: v[~sien] for k, v in A.items()}; PN = P[~sien]; TN = (np.cumsum(~sien) - 1)[T[(~sien[T]).all(1)]]; A = {k: v[sien] for k, v in A.items()}; P = P[sien]; T = (np.cumsum(sien) - 1)[T[sien[T].all(1)]]; uv = uv[sien]
# chaque point du fichier : son point d'origine, reconnu à sa place dans l'image et au corps
orig = np.zeros(len(P), int)
for i in range(len(P)): d = np.abs(coins[:, 1] - uv[i, 0]) + np.abs(1 - coins[:, 2] - uv[i, 1]); c = coins[d < d.min() + .0015, 0].astype(int); orig[i] = c[np.argmin(((avant[c] - P[i]) ** 2).sum(1))]
ec = np.linalg.norm(P - avant[orig], axis=1); print('points', len(P), 'retrouvés', len(np.unique(orig)), 'sur', n0, 'écart', ec.max().round(4)); assert ec.max() < .04
# les faces cachées (la doublure dans la manche d'une chemise) ne sont pas dans le jeu : elles n'y entrent pas non plus par la maille fine
nT = lambda F: 2 * len(F) - sum(len(set(f)) == 3 for f in F.tolist()); la = np.ones(len(F), bool); TEL = len(V1) == n0   # TEL : une maille assez fine telle quelle (les chemises de Baptiste et de Léon, la veste de Gaspard), seuls ses points bougent
if len(T) != nT(F) and not TEL: vus = set(map(tuple, np.sort(orig[T], 1).tolist())); la = np.array([any(tuple(sorted(t)) in vus for t in ((a, b, c), (a, c, d), (b, c, d), (a, b, d))) for a, b, c, d in F.tolist()]); assert len(T) == nT(F[la]), (len(T), nT(F[la]), 'un autre habit')
def range_(a): s = np.zeros((n0, a.shape[1])); k = np.zeros(n0); np.add.at(s, orig, a); np.add.at(k, orig, 1); return s / np.maximum(k, 1)[:, None], k > 0
# les points de la maille fine : ceux d'avant, puis les milieux ; ce que chacun doit à ceux d'avant
part = np.zeros((len(V1), n0), 'f4'); part[np.arange(n0), np.arange(n0)] = 1
E = np.unique(np.sort(np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); E = E[E[:, 0] != E[:, 1]]; C = np.array([[*dict.fromkeys(f)] + [-1] * (4 - len(set(f))) for f in F.tolist()]); k3 = (C < 0).any(1)
mil = np.concatenate([V[E].mean(1), np.where(k3[:, None], V[np.maximum(C, 0)][:, :3].mean(1), V[np.maximum(C, 0)].mean(1))]); d, ou = cKDTree(mil).query(V1[n0:]) if len(V1) > n0 else (np.zeros(1), []); assert d.max() < 1e-4, d.max()
for i, m in enumerate(ou):
    if m < len(E): part[n0 + i, E[m]] = .5
    else: c = C[m - len(E)]; c = c[c >= 0]; part[n0 + i, c] = 1 / len(c)
if not la.all():   # chaque petite face porte le milieu de la grande
    if len(V1) > n0: face = np.full(len(V1), -1); face[n0:] = np.where(ou >= len(E), ou - len(E), -1); mere = face[F1].max(1)
    else: mere = np.arange(len(F))   # la maille du jeu, déjà fine, n'est pas recoupée
    assert (mere >= 0).all(); F1, uv1, F, UV = F1[la[mere]], uv1[la[mere]], F[la], UV[la]; print('faces cachées, laissées de côté :', int((~la).sum()))
# les plis, dans le repère de chaque point ; le tissu est tombé plus près du corps : on garde les plis, pas l'amaigrissement
N1 = normales(V1, F1); dep = r1 - V1; l = (dep * N1).sum(1); e = np.concatenate([F1[:, [i, (i + 1) % 4]] for i in range(4)]); q = np.maximum(np.bincount(e.ravel(), minlength=len(V1)), 1).astype(float)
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
    if R['TAILLE']: garde = np.maximum(garde, (1 - s_(R['TAILLE'], R['TAILLE'] + .03, V1[:, 1])) * (np.abs(V1[:, 0]) < .25))   # sous la ceinture, la chemise reste dans le pantalon
    if R['DOS']: garde = np.maximum(garde, R['DOS'] * s_(R['TAILLE'] + .06, R['TAILLE'] + .20, V1[:, 1]) * s_(.02, -.04, V1[:, 2]))
    if R['POCHE'] and len(PN): garde = np.maximum(garde, 1 - s_(R['POCHE'] * .4, R['POCHE'], cKDTree(PN).query(V1)[0]))   # les poches cousues : le tissu reste dessous
    neuf = V1 + (neuf - V1) * (1 - garde)[:, None]; print('aisselles gardées :', int((garde > .5).sum()), 'points')
    if os.environ.get('SANS'):   # la même place dans l'image : plis_compose.py y efface le relief (SANS=<ce fichier>)
        from PIL import Image, ImageDraw; from scipy.ndimage import gaussian_filter; T_ = 2048; im = Image.new('L', (T_, T_)); dr = ImageDraw.Draw(im); [dr.polygon([(u * T_, (1 - v) * T_) for u, v in uv1[i].reshape(-1, 2)], fill=int(255 * garde[F1[i]].mean())) for i in range(len(F1))]; from scipy.ndimage import grey_dilation; m_ = grey_dilation(np.asarray(im), size=25).astype('f4'); np.savez_compressed(os.environ['SANS'], m=np.round(gaussian_filter(m_, 9)).astype('u1'))
if TEL:
    _, u_ = np.unique(np.round(P, 5), axis=0, return_inverse=True); u_ = u_.ravel(); k_ = np.maximum(np.bincount(u_), 1)[:, None]; soude = lambda a: np.stack([np.bincount(u_, a[:, c]) for c in range(3)], 1) / k_; T4 = np.c_[u_[T], u_[T[:, 2]]]; tri_ = lambda P: (lambda n: nrm(np.stack([np.bincount(T4[:, :3].ravel(), np.repeat(n[:, c], 3), len(k_)) for c in range(3)], 1)))(np.cross(P[T4[:, 1]] - P[T4[:, 0]], P[T4[:, 2]] - P[T4[:, 0]]))
    fixe = np.zeros(n0); lis = 0   # lis : là où le tissu est repassé, les normales aussi sont refaites, l'ancien creux n'y laisse pas d'ombre
    if R['POING']:   # la manchette ne bouge pas du tout : son ourlet rentré ressortirait
        for b1, b2 in ((7, 8), (13, 14)): p1, p2 = D['J'][[b1, b2]].astype(float); u = (p2 - p1) / np.linalg.norm(p2 - p1); v_ = V1 - p2; t_ = v_ @ u; fixe = np.maximum(fixe, s_(-R['POING'] - .04, -R['POING'], t_) * (np.linalg.norm(v_ - t_[:, None] * u, axis=1) < .10))
    d_ = soude(((neuf - avant) * (1 - fixe)[:, None])[orig])
    if R['COUDE']:
        X_ = soude(P) + d_; e_ = np.concatenate([T4[:, [0, 1]], T4[:, [1, 2]], T4[:, [2, 0]]]); e_ = e_[e_[:, 0] != e_[:, 1]]; q_ = np.maximum(np.bincount(e_.ravel(), minlength=len(X_)), 1)[:, None]; w_ = sum(1 - s_(R['COUDE'] * .5, R['COUDE'], np.linalg.norm(X_ - D['J'][b].astype(float), axis=1)) for b in (7, 13))[:, None]; Y_ = X_.copy()
        moy = lambda Y: np.stack([np.bincount(e_[:, 0], Y[e_[:, 1], c], len(Y)) + np.bincount(e_[:, 1], Y[e_[:, 0], c], len(Y)) for c in range(3)], 1) / q_ - Y
        for _ in range(3):   # l'entaille est d'abord comblée : une surface très lissée passe au-dessus d'elle, et ce qui est plus creux qu'elle remonte
            L_ = Y_.copy()
            for _ in range(30): L_ += moy(L_) * .5 * (w_ > 0)
            n_ = tri_(L_) * np.sign((tri_(Y_) * nrm(Y_ - L_)).sum(1).mean() or 1); h_ = ((Y_ - L_) * n_).sum(1); h_ -= np.median(h_[w_[:, 0] > .3]); Y_ += n_ * (np.clip(-.0015 - h_, 0, .02) * w_[:, 0])[:, None]
        for pas in [.5, -.52] * 24: Y_ += moy(Y_) * pas * w_   # un pas en avant, un en arrière : le creux s'efface sans que la manche maigrisse
        lis = np.minimum(w_ * 1.5, 1); d_ += Y_ - X_; print('coudes repassés :', int((w_ > .5).sum()), 'points, au plus', np.linalg.norm(Y_ - X_, axis=1).max().round(4), 'm')
    P0 = soude(P); N0 = nrm(soude(A['NORMAL'].astype(float))); n0_ = tri_(P0); sg = np.sign((n0_ * N0).sum(1).mean()); N_ = nrm(sg * tri_(P0 + d_) + (N0 - sg * n0_) * (1 - lis)); Y = np.concatenate([P + d_[u_], PN]); Q = np.concatenate([N_[u_], AN['NORMAL'].astype(float) / 127]); o_ = np.r_[np.where(sien)[0], np.where(~sien)[0]]; r_ = np.empty(len(o_), int); r_[o_] = np.arange(len(o_)); Y, Q = Y[r_], Q[r_]
    m, nd = g._m(NOM); O = (Y.min(0) + Y.max(0)) / 2; S = float((Y.max(0) - Y.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); a_ = m['primitives'][0]['attributes']; ty = lambda k: (g.J['accessors'][a_[k]]['type'], bool(g.J['accessors'][a_[k]].get('normalized'))); a_['POSITION'] = g._ajoute(np.round((Y - O) / S * 32767).astype('<i2'), 34962, *ty('POSITION')); a_['NORMAL'] = g._ajoute(np.round(Q * 127).astype('i1'), 34962, *ty('NORMAL')); g.J.setdefault('extras', {})[CLE] = 1; g.sauve(sys.argv[1]); print(NOM, ':', len(Y), 'points, le plus déplacé de', np.linalg.norm(d_, axis=1).max().round(3), 'm'); sys.exit()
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
    if R['POCHE'] and NOM == 'Susz_haut':   # une poche est taillée dans la même toile, rayures raccordées : elle lit l'image là où la chemise passe dessous (avant, un aplat bleu)
        g_ = (np.arange(12) + .5) / 12; a_, b_ = (x.ravel()[:, None, None] for x in np.meshgrid(g_, g_)); de = lambda q: (1 - a_) * (1 - b_) * q[:, 0] + a_ * (1 - b_) * q[:, 1] + a_ * b_ * q[:, 2] + (1 - a_) * b_ * q[:, 3]
        f_ = np.where((np.abs(V1[F1].mean(1)[:, 0]) < .20) & (V1[F1].mean(1)[:, 2] > .05) & (V1[F1].mean(1)[:, 1] > 1.2))[0]; X_ = np.concatenate([de(V1[F1[i]][None])for i in f_]); U_ = np.concatenate([de(uv1[i].reshape(1, 4, 2)) for i in f_]); X_, U_ = X_.reshape(-1, 3), U_.reshape(-1, 2)
        for cote in (-1, 1):
            m_ = X_[:, 0] * cote > .02; q_ = np.where(PN[:, 0] * cote > 0)[0]; ar = cKDTree(X_[m_][:, :2]); ii = ar.query(PN[q_].mean(0)[None, :2], k=1)[1][0]
            for i in q_: k_ = ar.query(PN[i, :2], k=16)[1]; M_ = np.c_[np.ones(16), X_[m_][k_][:, :2] - PN[i, :2]]; AN['TEXCOORD_0'] = AN['TEXCOORD_0'].astype(float); AN['TEXCOORD_0'][i] = np.linalg.lstsq(M_, U_[m_][k_], rcond=None)[0][0] * [1, -1] + [0, 1]
        AN['TEXCOORD_0'] = np.round(AN['TEXCOORD_0'] * 65535).clip(0, 65535); print('poches rayées : largeur dans l\'image', (np.ptp(AN['TEXCOORD_0'][q_], 0) / 65535 * 1024).round(0), 'points')
    tri = np.concatenate([tri, TN + len(s)]); fin = {k: v if v is None else np.concatenate([v, AN[k].astype(v.dtype)]) for k, v in fin.items()}
m, nd = g._m(NOM); Y = np.concatenate([X[s], PN]); O = (Y.min(0) + Y.max(0)) / 2; S = float((Y.max(0) - Y.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); p = m['primitives'][0]; genre = {k: g.J['accessors'][i] for k, i in p['attributes'].items()}; fin['POSITION'] = np.round((Y - O) / S * 32767).astype('<i2')
p['attributes'] = {k: g._ajoute(fin[k], 34962, genre[k]['type'], bool(genre[k].get('normalized'))) for k in p['attributes']}; p['indices'] = g._ajoute(tri.reshape(-1).astype('<u2'), 34963, 'SCALAR'); g.J.setdefault('extras', {})[CLE] = 1; g.sauve(sys.argv[1])
print(NOM, ':', len(P) + len(PN), '->', len(s) + len(PN), 'points,', len(T) + len(TN), '->', len(tri), 'triangles ; pli le plus fort', np.nanmax(np.linalg.norm(X[:n0] - avant - off, axis=1)).round(3), 'm')
