"""La peau d'un vrai visage, ramenée sur les nôtres : le relief des pores et des rides fines, le rouge des joues et du nez, le semis de la barbe. Ses traits ne servent pas : seulement son grain.
Source : « Infinite, 3D Head Scan » par Lee Perry-Smith, licence Creative Commons Attribution 3.0 (www.triplegangers.com, www.ir-ltd.net), tel que distribué dans three.js, examples/models/gltf/LeePerrySmith. LE CITER PARTOUT OÙ LE JEU EST MONTRÉ (écran des crédits).
Usage : python3 blender/reel/peau_vraie.py <dossier LeePerrySmith> assets/reel        (une minute ; écrit peau_teint.webp et peau_relief.webp, lus par GRAIN et COU dans src/reel/peau.js)
Le visage est debout dans les deux images : x de son oreille droite à sa gauche, y du front au menton. peau_teint : en haut le teint (128 = rien, 400 par unité de logarithme), en bas les poils (32 par écart type). peau_relief : 38 par écart type, plus sombre = plus creux.
Tous nos visages (MakeHuman) partagent la même image à plat : un seul calage, fait sur le joueur, sert à tout le monde."""
import sys, os, numpy as np, cv2, bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
from scipy.interpolate import RBFInterpolator
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import *
SCAN, SORTIE = sys.argv[1], sys.argv[2]; CADRE = (.745, .32107, 1., .71107); GW, GH = 2048, 1366   # le morceau de l'image des visages qui est refait : symétrique autour du nez
pente = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); flou = lambda a, s: cv2.GaussianBlur(np.asarray(a, 'f4'), (0, 0), s)

# 1. le relevé calé sur notre tête : des repères lus sur les deux visages, puis chaque point ramené à la peau la plus proche
def normales(P, F):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); [np.add.at(N, F[:, k], n) for k in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
def soude(P, F): u, i = np.unique(np.round(P, 5), axis=0, return_inverse=True); i = i.ravel(); return u, i[F], i
def remplir(X, Y, F, V, w, h, garde=None, bord=0.):   # des triangles à plat, une valeur par sommet ; garde : la profondeur, le plus près gagne
    R = np.full((h, w, V.shape[1]), np.nan)
    for a, b, e in F:
        x0, x1 = int(max(0, np.floor(min(X[a], X[b], X[e])))), int(min(w - 1, np.ceil(max(X[a], X[b], X[e])))); y0, y1 = int(max(0, np.floor(min(Y[a], Y[b], Y[e])))), int(min(h - 1, np.ceil(max(Y[a], Y[b], Y[e])))); d = (X[b] - X[a]) * (Y[e] - Y[a]) - (X[e] - X[a]) * (Y[b] - Y[a])
        if x1 < x0 or y1 < y0 or abs(d) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); u = ((gx - X[a]) * (Y[e] - Y[a]) - (X[e] - X[a]) * (gy - Y[a])) / d; v = ((X[b] - X[a]) * (gy - Y[a]) - (gx - X[a]) * (Y[b] - Y[a])) / d; m = (u >= -bord - 1e-6) & (v >= -bord - 1e-6) & (u + v <= 1 + bord + 1e-6)
        c = V[a] + u[..., None] * (V[b] - V[a]) + v[..., None] * (V[e] - V[a]); r = R[y0:y1 + 1, x0:x1 + 1]
        if garde is not None: m &= ~(r[..., 0] >= c[..., 0])
        r[m] = c[m]
    return R
class Vue:   # la profondeur d'une tête vue de face ou de son profil gauche : lire un point, c'est retrouver sa place dans l'espace
    def __init__(s, P, F, c, L, profil): s.c, s.L, s.p = c, L, profil; h, z = (-P[:, 2], P[:, 0]) if profil else (P[:, 0], P[:, 2]); s.D = remplir((h - c[0]) / L * 900 + 450, -(P[:, 1] - c[1]) / L * 900 + 450, F, z[:, None], 900, 900, 1)[..., 0]
    def __call__(s, x, y): h = -x if s.p else x; i, j = int(-(y - s.c[1]) / s.L * 900 + 450), int((h - s.c[0]) / s.L * 900 + 450); z = np.nanmedian(s.D[i - 1:i + 2, j - 1:j + 2]); return [z, y, x] if s.p else [x, y, z]
A, P, F = Glb(os.path.join(SORTIE, 'hommes_jeu.glb')).maille('Weygand_visage'); U = A['TEXCOORD_0'].astype(float) / 65535; B, Q, G = Glb(os.path.join(SCAN, 'LeePerrySmith.glb')).maille('LeePerrySmith'); V = B['TEXCOORD_0'].astype(float)
P0, F0, iP = soude(P, F); Q0, G0, _ = soude(Q, G); NP, NQ = normales(P0, F0), normales(Q0, G0); f_, s_, g_, t_ = Vue(P0, F0, (0, 1.63), .26, 0), Vue(P0, F0, (-.09, 1.63), .26, 1), Vue(Q0, G0, (0, 1.), 6.5, 0), Vue(Q0, G0, (0, 1.), 6.5, 1); px = lambda a, b: g_((a - 450) / 900 * 6.5, 1 - (b - 450) / 900 * 6.5)
R = [(f_(0, 1.5855), g_(-.094, 1.12)), (f_(0, 1.6235), g_(-.09, 1.86)), (f_(0, 1.5735), px(436, 461)), (f_(0, 1.607), g_(-.09, 1.55)), (f_(0, 1.65), g_(-.08, 2.25)), (f_(0, 1.69), g_(-.06, 3.)), (f_(0, 1.72), g_(-.05, 3.6))]   # le nez, le front
R += [(f_(0, y), px(*p)) for y, p in ((1.5630, (438, 510)), (1.5560, (440, 526)), (1.5495, (440, 545)), (1.5400, (440, 566)), (1.5285, (441, 612)), (1.5160, (443, 645)))]   # les lèvres, le menton
for s, D in ((-1, ((389, 444), (392, 353), (311, 362), (346, 364), (346, 370), (350, 326), (357, 305), (290, 312), (345, 388), (381, 535), (410, 528), (362, 232), (300, 455), (355, 585))), (1, ((480, 444), (480, 353), (564, 362), (525, 364), (525, 370), (522, 326), (515, 305), (585, 312), (526, 388), (503, 535), (471, 528), (512, 232), (574, 455), (520, 585)))):
    R += [(f_(s * x, y), px(*p)) for (x, y), p in zip(((.0147, 1.5850), (.0150, 1.6215), (.0418, 1.6218), (.0297, 1.6295), (.0297, 1.6180), (.0297, 1.6360), (.0300, 1.6420), (.0545, 1.6400), (.0300, 1.6095), (.0245, 1.5553), (.0115, 1.5555), (.0300, 1.6800), (.0460, 1.5800), (.0330, 1.5330)), D)]   # les narines, les coins des yeux, les paupières, les sourcils, la bouche, les joues
for a, b in (((.0540, 1.6335), (.15, 1.84)), ((.0560, 1.5775), (.35, .70)), ((.0415, 1.6200), (-.21, 1.52)), ((.0615, 1.6150), (.40, 1.35)), ((.0760, 1.5450), (.95, .20)), ((.0250, 1.5450), (-.15, .10)), ((.0950, 1.6500), (1.05, 2.15)), ((.0550, 1.6900), (.30, 2.95))):   # l'oreille et la mâchoire
    a, b = s_(*a), t_(*b); R.append((a, b))
    if a[0] > .05: R.append(([-a[0], *a[1:]], [-b[0] - .19, *b[1:]]))   # l'autre côté : le relevé est décalé de neuf centièmes
a, b = np.array([r[0] for r in R]), np.array([r[1] for r in R]); peau = BVHTree.FromPolygons(Q0.tolist(), G0.tolist()); b = np.array([list(peau.find_nearest(Vector(p))[0]) for p in b]); cale = RBFInterpolator(a, b, kernel='thin_plate_spline', smoothing=1e-9, degree=1)
u0 = np.zeros((len(P0), 2)); u0[iP] = U; ile = np.where((u0[:, 0] > .70) & (u0[:, 1] > .25) & (u0[:, 1] < .80) & (P0[:, 1] > 1.47))[0]
for tour, loin in enumerate((.45, .35, .25, .2, .2, .2)):
    T = cale(P0); K, C = [], []
    for i in ile:
        p, _, k, e = peau.find_nearest(Vector(T[i]))
        if p is not None and e < loin and NQ[G0[k]].mean(0) @ NP[i] > .55: K.append(i); C.append(list(p))
    K, C = np.array(K), np.array(C); e = np.linalg.norm(T[K] - C, axis=1); r = np.random.default_rng(tour).permutation(len(K))[:1100]; cale = RBFInterpolator(np.r_[a, P0[K[r]]], np.r_[b, C[r]], kernel='thin_plate_spline', smoothing=np.r_[np.full(len(a), 2e-7), np.full(len(r), 2e-6)], degree=1)
print('calage : écart médian', np.median(e).round(4), '95 %', np.quantile(e, .95).round(4), '(1 = 5 cm)'); T = cale(P0)[iP]

# 2. pour chaque point de notre image à plat, la place du même point dans l'image du relevé
w, h = GH // 4 + 1, GW // 4 + 1; X, Y = (U[:, 0] - CADRE[0]) / (CADRE[2] - CADRE[0]), (U[:, 1] - CADRE[1]) / (CADRE[3] - CADRE[1]); pos = remplir(X * (w - 1), Y * (h - 1), F, T, w, h, bord=.02); ok = ~np.isnan(pos[..., 0]); uv = np.zeros((h, w, 2), 'f4'); peau = BVHTree.FromPolygons(Q.tolist(), G.tolist())
for y, x in np.argwhere(ok):
    p, _, k, _ = peau.find_nearest(Vector(pos[y, x])); o, m, n = Q[G[k]]; m, n, p = m - o, n - o, np.array(p) - o; mm, mn, nn, pm, pn = m @ m, m @ n, n @ n, p @ m, p @ n; d = mm * nn - mn * mn or 1e-12; s, t = (nn * pm - mn * pn) / d, (mm * pn - mn * pm) / d; uv[y, x] = (1 - s - t) * V[G[k, 0]] + s * V[G[k, 1]] + t * V[G[k, 2]]
uv[..., 1] = np.where(ok, 1 - uv[..., 1], 0); m = ok.copy()
for _ in range(14): k = cv2.dilate(m.astype('u1'), np.ones((3, 3))) > 0; c = cv2.blur(m.astype('f4'), (3, 3)); n = k & ~m; uv[n] = cv2.blur(np.where(m[..., None], uv, 0), (3, 3))[n] / c[n][:, None]; m = k   # les bords, prolongés
debout = lambda a: cv2.rotate(a, cv2.ROTATE_90_CLOCKWISE); lire = lambda n, g, l=1: debout(cv2.remap(cv2.imread(os.path.join(SCAN, n), g).astype('f4'), uv_[..., 0] * l - .5, uv_[..., 1] * l - .5, cv2.INTER_CUBIC)); uv_ = cv2.resize(uv, (GH, GW)); MM = debout((cv2.resize(ok.astype('f4'), (GH, GW)) > .5).astype('u1')) > 0
D = lire('Infinite-Level_02_Disp_NoSmoothUV-4096.jpg', 0, 4096); W, H = GW // 2, GH // 2; C = cv2.resize(np.clip(lire('Map-COL.jpg', 1, 1024), 0, 255), (W, H), interpolation=cv2.INTER_AREA)[..., ::-1]; M = cv2.resize(MM.astype('f4'), (W, H), interpolation=cv2.INTER_AREA) > .99

# 3. le teint, sans la barbe, les sourcils, les taches ni la lumière de la photo
X, Y = np.meshgrid(np.arange(W), np.arange(H)); sx = np.abs(X - W / 2); ov = lambda cx, cy, a, b: ((sx - cx) / a) ** 2 + ((Y - cy) / b) ** 2; lum = np.array([.21, .72, .07], 'f4'); dist = lambda m: cv2.distanceTransform(m.astype('u1'), cv2.DIST_L2, 5)
def comble(a, w):   # un trou rempli par ce qui l'entoure, du plus fin au plus large
    a = np.asarray(a, 'f4').reshape(*w.shape, -1); w = np.asarray(w, 'f4'); L = [(a * w[..., None], w)]; demi = lambda c: cv2.resize(c, (c.shape[1] // 2, c.shape[0] // 2), interpolation=cv2.INTER_AREA)
    while min(L[-1][1].shape) > 4: c, k = L[-1]; k = demi(k); L.append((demi(c).reshape(*k.shape, -1), k))
    r = L[-1][0] / np.maximum(L[-1][1], 1e-6)[..., None]
    for c, k in L[-2::-1]: r = cv2.resize(r, (k.shape[1], k.shape[0]), interpolation=cv2.INTER_CUBIC).reshape(c.shape); q = (np.minimum(1, k * 4) * (k > 0))[..., None]; r = c / np.maximum(k, 1e-6)[..., None] * q + r * (1 - q)
    return r.squeeze()
def seme(a, zones, pas, graine=5):   # une matière étendue : des morceaux pris au hasard dans une zone sûre, cousus sans répétition visible
    al = np.random.default_rng(graine); a = a.reshape(H, W, -1); gx, gy = np.meshgrid(np.arange(-1, W // pas + 2), np.arange(-1, H // pas + 2)); cx, cy = ((g + al.uniform(.1, .9, gx.shape)).ravel() * pas for g in (gx, gy)); n1, n2 = (flou(al.normal(size=(H, W)), 5) * 55 for _ in range(2)); pres = np.full((H, W), 1e9, 'f4'); k = np.zeros((H, W), int); r, p = np.zeros_like(a, 'f4'), np.zeros((H, W), 'f4')
    for i in range(len(cx)): d = (X + n1 - cx[i]) ** 2 + (Y + n2 - cy[i]) ** 2; m = d < pres; pres[m] = d[m]; k[m] = i
    for i in np.unique(k):
        x0, x1, y0, y1 = zones[int(cx[i] > W / 2)]; ox, oy = int(al.uniform(x0 + pas, x1 - pas) - cx[i]), int(al.uniform(y0 + pas, y1 - pas) - cy[i]); u0, v0 = max(0, int(cx[i]) - 2 * pas), max(0, int(cy[i]) - 2 * pas); u1, v1 = min(W, u0 + 4 * pas), min(H, v0 + 4 * pas)
        if u1 > u0 and v1 > v0: q = flou(k[v0:v1, u0:u1] == i, 1.6); r[v0:v1, u0:u1] += q[..., None] * a[np.ix_(np.clip(np.arange(v0, v1) + oy, y0, y1 - 1), np.clip(np.arange(u0, u1) + ox, x0, x1 - 1))]; p[v0:v1, u0:u1] += q
    return (r / np.maximum(p, 1e-3)[..., None]).squeeze()
L = np.log((C / 255) ** 2.2 + .004).astype('f4'); lu = L @ lum; levres, yeux, oreille = ov(0, 430, 68, 49) < 1, ov(88, 250, 74, 26) < 1, ov(392, 278, 74, 100) < 1; crane = (Y < 46) | (sx > 470)
sourcil = (sx > 8) & (sx < 205) & (Y > 172) & (Y < 262) & (lu < flou(np.where(M, lu, -1.2), 38) - .10); sourcil = (cv2.dilate(sourcil.astype('u1'), np.ones((13, 13))) > 0) | ((sx < 205) & (sx > 20) & (Y > 183) & (Y < 212 + sx * .16))
grain = np.sqrt(flou(np.where(M & ~sourcil & ~(ov(0, 430, 66, 47) < 1) & ~yeux, (lu - flou(lu, 1.6)) ** 2, 0), 9)); barbe = np.where(sourcil | (ov(0, 430, 66, 47) < 1), 0, pente(1.7, 3., grain / np.median(grain[90:160, 380:640])) * (Y > 265) * (sx < 470)).astype('f4')
barbe = np.maximum(barbe, barbe[:, ::-1]) * (ov(0, 430, 100, 70) > 1); barbe = np.clip(flou(cv2.dilate(barbe, np.ones((15, 15))), 9), 0, 1)
e = L - np.stack([flou(np.where(M, L[..., i], L[M][:, i].mean()), 7) for i in range(3)], -1); r = e[..., 0] - .5 * e[..., 1] - .5 * e[..., 2]; tache = cv2.dilate((((r > .10) | ((e @ lum < -.13) & (barbe < .2))) & ~sourcil & ~levres & ~yeux).astype('u1'), np.ones((9, 9))) > 0
sain = (M & ~sourcil & ~levres & ~yeux & ~oreille & ~crane & ~tache).astype('f4'); R = L - np.median(L[(sain > 0) & (barbe < .02)], 0); q = sain * (1 - barbe) ** 4; b5 = flou(q, 5); large = comble(np.stack([flou(R[..., i] * q, 5) / np.maximum(b5, 1e-3) for i in range(3)], -1), b5 > .15); fin = np.where((sain * (barbe < .5))[..., None] > 0, R - large, 0)
bon = sain * (1 - barbe) ** 2 * (1 - np.clip(1.5 - ov(105, 432, 80, 62), 0, 1)); bon = np.clip(flou(cv2.erode(bon.astype('f4'), np.ones((5, 5))), 4), 0, 1); fin = fin * bon[..., None] + seme(fin, [(300, 512, 66, 170), (512, 724, 66, 170)], 34) * np.sqrt(1 - bon * bon)[..., None]   # le grain fin du front, étendu là où le relevé a des poils
nez = np.exp(-ov(0, 296, 22, 66) ** 2); l2 = comble(np.where((bon > .5)[..., None], large, 0), (bon > .5) * (1. - (nez > .4))); l2 = np.stack([flou(l2[..., i], 5) for i in range(3)], -1); l2 = .75 * l2 + .25 * l2[:, ::-1]; clair = l2 @ lum; rouge = l2 - clair[..., None]; rouge[..., 2] = np.minimum(rouge[..., 2], rouge[..., 1] + .02); clair = np.clip(clair - flou(clair, 30), -.10, .035) * (1 - .9 * np.exp(-ov(0, 285, 74, 92) ** 4))   # la couleur reste (le sang boit le bleu autant que le vert : jamais de violet) ; l’éclairage de la photo, non
doux = np.clip(1 - .62 * np.exp(-ov(88, 286, 74, 32) ** 2) - .30 * np.exp(-ov(0, 296, 62, 72) ** 2) - .55 * np.exp(-ov(108, 434, 66, 56) ** 2), 0, 1); hors = (1 - pente(.92, 1.2, ov(0, 285, 345, 262))) * pente(.75, 1.2, ov(0, 430, 66, 45)) * pente(.8, 1.7, ov(88, 250, 60, 17)) * pente(1, 1.35, ov(392, 278, 66, 92))
teint = ((rouge * .9 + .55 * clair[..., None]) * doux[..., None] + np.clip(fin, -.14, .10)) * hors[..., None]

couture = np.zeros((GH, GW), 'u1')   # devant chaque oreille, le relevé est cousu : une longue cicatrice verticale, remplacée par la joue d'à côté
for t in ([(530, 330), (470, 480), (430, 600), (390, 750), (366, 850)], [(1540, 385), (1575, 460), (1605, 580), (1620, 680), (1650, 780), (1695, 870)]): cv2.polylines(couture, [np.array(t)], False, 255, 44)
couture = flou(couture / 255., 8)

# 4. la barbe : un même semis de poils partout ; sa place vient du masque de chacun (_PT.z)
q = (np.clip(barbe * 2 - 1, 0, 1) * ~tache * pente(0, 30, dist(M)) * (Y < 560) * (cv2.resize(couture, (W, H)) < .1)).astype('f4'); g = comble(((R - large) @ lum)[..., None], q > .5); g -= flou(g * q, 14) / np.maximum(flou(q, 14), 1e-3); g /= np.maximum(np.sqrt(flou(g * g * q, 18) / np.maximum(flou(q, 18), 1e-3)), 1e-2)
q = np.clip(flou(cv2.erode(q, np.ones((9, 9))), 5), 0, 1); poil = np.clip(g * q + seme(g, [(196, 322, 372, 505), (702, 828, 372, 505)], 38) * np.sqrt(1 - q * q), -3, 1.6); bas = pente(46, 6, dist(M & (Y < 640))) * (Y > 420); poil = poil * (1 - .6 * bas) + 1.1 * bas   # sous la mâchoire, elle s'éclaircit

# 5. le relief : ce qui est plus fin que trois millimètres
gros = lambda a: cv2.resize(np.asarray(a, 'f4'), (GW, GH)); mf = MM.astype('f4'); haut = lambda s: np.where(MM, D - flou(D * mf, s) / np.maximum(flou(mf, s), 1e-3), 0); a, b = haut(10), haut(4); k = gros(np.clip(1.25 - ov(0, 108, 235, 74), 0, 1) ** .5) * .75; z = a * (1 - k) + b * k; z = z * (1 - couture) + np.where(np.arange(GW) < GW / 2, np.roll(z, -76, 1), np.roll(z, 76, 1)) * couture; z = np.clip(z / z[650:760, 620:760].std(), -3.2, 1.5)
trou = lambda f, r, *o: 1 - f * np.clip(r - ov(*o), 0, 1); m = pente(1, 1.4, ov(392, 278, 66, 92)) * pente(.9, 1.6, ov(88, 250, 46, 9)) * (.35 + .65 * pente(.9, 1.7, ov(88, 250, 74, 28))) * pente(.8, 1.3, ov(0, 431, 54, 9))   # ni ses oreilles, ni ses yeux, ni sa bouche
for t in ((.75, 1.6, 105, 208, 105, 34), (.9, 1.7, 46, 342, 34, 30), (.8, 1.6, 0, 378, 14, 18), (.45, 1.5, 88, 284, 96, 40), (.8, 1.6, 0, 481, 20, 18), (.7, 1.5, 0, 505, 70, 9), (.72, 1.4, 0, 144, 150, 26)): m = m * trou(*t)   # ses sourcils, ses narines, son menton, son grand pli du front
relief = z * gros(np.clip(m, 0, 1)) * pente(0, 40, dist(MM))
poil = 128 + (np.clip(128 + poil * 32, 0, 255) - 128) * pente(2, 26, np.minimum(Y, H - 1 - Y)); image = np.vstack([np.clip(128 + teint[..., ::-1] * 400, 0, 255), np.repeat(poil[..., None], 3, 2)]).astype('u1')
for n, i, q in (('peau_teint', image, 88), ('peau_relief', np.clip(128 + relief * 38, 0, 255).astype('u1'), 72)): f = os.path.join(SORTIE, n + '.webp'); cv2.imwrite(f, i, [cv2.IMWRITE_WEBP_QUALITY, q]); print(n, i.shape, os.path.getsize(f), 'octets')
