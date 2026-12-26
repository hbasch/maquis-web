"""L'horloge comtoise de la ferme : le laiton estampé, l'émail du cadran, la lentille du balancier et les bouquets peints de la caisse, dans une seule image.
Le modèle suivi : les comtoises du Haut-Jura des années 1850 à 1880 (caisse de sapin peinte, violonnée, 48 cm sur 26, 2,32 m de haut ; cadran d'émail à chiffres romains dans un fronton de laiton d'une seule pièce, à fleurs).
Une tôle estampée est un relief en hauteur : chaque pétale, chaque feuille est posée par sa hauteur, la plus haute gagne, puis la presse arrondit tout.
cui_comtoise_diff.webp   : couleur, et transparence du contour
cui_comtoise_nor_gl.webp : relief (rouge, vert), brillant (bleu)
Usage : python3 comtoise.py <assets/reel>"""
import sys, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
OUT = sys.argv[-1]; rng = np.random.default_rng(1868); T = 1024; pi = math.pi
g = lambda a, s: cv2.GaussianBlur(a.astype('f4'), (0, 0), s) if s > 0 else a
s8 = lambda c: np.clip(np.where(c <= .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055), 0, 1)
lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def bruit(h, w, pas, graine=0):
    r = np.random.default_rng(graine); q = r.random((int(h / pas) + 3, int(w / pas) + 3)).astype('f4'); return cv2.resize(q, None, fx=pas, fy=pas, interpolation=cv2.INTER_CUBIC)[:h, :w]
def fb(h, w, pas, graine=0): return .55 * bruit(h, w, pas, graine) + .30 * bruit(h, w, max(2, pas / 2.1), graine + 1) + .15 * bruit(h, w, max(2, pas / 4.3), graine + 2)


class Tole:
    """Une plaque en millimètres : x de -l/2 à l/2, y de 0 à h ; z la hauteur du relief."""
    def __init__(s, l, h, W, H, q=2):
        s.q, s.W, s.H, s.l, s.h = q, W, H, l, h; x = (np.arange(W * q) + .5) / (W * q) * l - l / 2; y = h - (np.arange(H * q) + .5) / (H * q) * h; s.X, s.Y = np.meshgrid(x.astype('f4'), y.astype('f4')); s.z = np.zeros_like(s.X); s.c = np.zeros(s.X.shape + (3,), 'f4'); s.a = np.zeros_like(s.X); s.pm = W * q / l
    def coin(s, x, y, r):   # le morceau de plaque autour d'un point
        i0, i1 = int((x - r + s.l / 2) * s.pm), int((x + r + s.l / 2) * s.pm) + 1; k = s.H * s.q / s.h; j0, j1 = int((s.h - y - r) * k), int((s.h - y + r) * k) + 1; return np.s_[max(0, j0):max(0, j1), max(0, i0):max(0, i1)]
    def pose(s, w, z, m, coul=None):   # la plus haute gagne
        v = s.z[w]; k = m & (z > v); v[k] = z[k]
        if coul is not None: c = s.c[w]; c[k] = coul[k] if getattr(coul, 'ndim', 1) == 3 else coul; s.a[w][k] = 1
    def petale(s, x, y, a, rl, rt, h0, h1, tilt=0, coul=None):
        """Un galet allongé : rl dans le sens a, rt en travers ; tilt : il se relève vers son bout."""
        w = s.coin(x, y, max(rl, rt) * 1.05); dx, dy = s.X[w] - x, s.Y[w] - y; u, v = (dx * math.cos(a) + dy * math.sin(a)) / rl, (-dx * math.sin(a) + dy * math.cos(a)) / rt; q = u * u + v * v; m = q < 1; z = h0 + h1 * np.sqrt(np.maximum(0, 1 - q)) + tilt * u; s.pose(w, z, m, None if coul is None else coul(u, v))
    def feuille(s, x, y, a, L, l, h0=.6, h1=1.7, dents=7, courbe=0., coul=None):
        w = s.coin(x + math.cos(a) * L / 2, y + math.sin(a) * L / 2, L * .72); dx, dy = s.X[w] - x, s.Y[w] - y; t = (dx * math.cos(a) + dy * math.sin(a)) / L; v = (-dx * math.sin(a) + dy * math.cos(a)) - courbe * L * t * (1 - t) * 4 * .25
        la = l * np.maximum(0, np.sin(pi * np.clip(t, 0, 1) ** .78)) ** .9 * (1 - .13 * np.abs(((t * dents) % 1) - .5) * 2); k = np.abs(v) / np.maximum(la, 1e-3); m = (t > 0) & (t < 1) & (k < 1); nerv = np.abs(np.sin((t * dents * .8 - k * .75) * pi)); z = h0 + h1 * (1 - k ** 1.7) * (.55 + .45 * np.sin(pi * np.clip(t, 0, 1))) + .34 * nerv * (1 - k) - .75 * np.exp(-(v / .55) ** 2) * (t < .93); s.pose(w, z, m, None if coul is None else coul(t, v / np.maximum(la, 1e-3)))
    def rose(s, x, y, r, rot=0., h=3.2, coul=None):
        for k, (n, ro, rl, rt, e) in enumerate(((7, .72, .36, .40, .0), (6, .48, .34, .36, .30), (5, .27, .27, .29, .56), (3, .10, .18, .20, .78))):
            for i in range(n):
                a = rot + (i + .5 * k) * 2 * pi / n + rng.normal(0, .06); s.petale(x + math.cos(a) * ro * r, y + math.sin(a) * ro * r, a, rl * r, rt * r * 1.05, h * (.18 + e * .9), h * .36, h * .16, None if coul is None else (lambda u, v, kk=k: coul(u, v, kk)))
    def marguerite(s, x, y, r, n=9, rot=0., h=2.2, coul=None, coeur=None):
        for i in range(n): a = rot + i * 2 * pi / n; s.petale(x + math.cos(a) * .60 * r, y + math.sin(a) * .60 * r, a, .42 * r, .60 * r * math.sin(pi / n) * 1.25, h * .2, h * .5, h * .15, coul)
        s.petale(x, y, 0, .27 * r, .27 * r, h * .5, h * .5, 0, coeur or coul)
    def tige(s, pts, r0, r1, h0=.4, h1=1.0, coul=None):
        P = np.array(pts, 'f4'); t = np.linspace(0, 1, 60); C = np.zeros((60, 2)); n = len(P) - 1
        for i in range(n + 1): C += np.outer(math.comb(n, i) * (1 - t) ** (n - i) * t ** i, P[i])
        for (x, y), k in zip(C, t): r = r0 + (r1 - r0) * k; s.petale(x, y, 0, r, r, h0, h1, 0, coul)
    def epi(s, x, y, a, L, coul=None):   # un épi de blé
        n = int(L / 4.2)
        for i in range(n):
            t = i / n; q = (4.6 - 2.0 * t); cx, cy = x + math.cos(a) * L * t, y + math.sin(a) * L * t
            for c in (-1, 1): b = a + c * .42; s.petale(cx + math.cos(b) * q * .6 - math.sin(a) * c * 1.5, cy + math.sin(b) * q * .6 + math.cos(a) * c * 1.5, b, q, 1.75, .8 + .5 * (i % 2), 1.2, .2, coul)
        s.petale(x + math.cos(a) * (L + 2), y + math.sin(a) * (L + 2), a, 4.2, 1.7, 1.0, 1.2, 0, coul)
    def petit(s, *l):   # rendu à la taille de l'image
        return [cv2.resize(np.ascontiguousarray(v, dtype='f4'), (s.W, s.H), interpolation=cv2.INTER_AREA) for v in l]


def pente(z, pm, force):   # normales : x vers la droite, y vers le haut
    gy, gx = np.gradient(z * pm); n = np.dstack([-gx * force, gy * force, np.ones_like(z)]); return n / np.linalg.norm(n, axis=2, keepdims=True)
def laiton(t, m, force=.85, graine=3):
    """La couleur du laiton qu'on n'a plus astiqué : clair sur les reliefs, brun dans les creux, quelques taches."""
    z = t.z; pm = t.pm; h, w = z.shape; cr = np.clip((g(z, 2.6 * pm) - z) / .75, 0, 1) * .85 + np.clip((g(z, .8 * pm) - z) / .28, 0, 1) * .55 + .30 * (1 - lis(.3, 1.5, z - g(z, 30 * pm) + 1.0)); so = np.clip((z - g(z, 3.2 * pm)) / 1.5, 0, 1); ta = lis(.50, .80, fb(h, w, 34 * pm / 3.6, graine)); fin = bruit(h, w, 2.2, graine + 9)
    c = np.array([.60, .405, .145]) * (1 + .30 * so[..., None]) * (.86 + .22 * fin[..., None]); c = c * (1 - np.clip(cr, 0, 1)[..., None] * np.array([.80, .84, .88])); c = c * (1 - ta[..., None] * np.array([.34, .42, .50])); r = np.clip(.30 + .16 * ta + .40 * np.clip(cr, 0, 1) - .06 * so + .06 * (fin - .5), .18, .9); return c, pente(z, pm, force), r

A = np.zeros((T, T, 4), 'f4'); B = np.zeros((T, T, 3), 'f4'); B[..., :2] = .5; B[..., 2] = .6
def range_(x, y, c, a, n, r):   # une pièce dans la planche ; la couleur déborde du contour, sinon un liseré noir de loin
    h, w = a.shape; M = a[..., None]; num, den = c * M, M.copy()
    for s in (1.5, 4, 10, 30): b, q = g(c * M, s), g(a, s)[..., None]; k = (den < .6) * .05; num, den = num + b * k, den + q * k
    A[y:y + h, x:x + w, :3] = num / np.maximum(den, 1e-4); A[y:y + h, x:x + w, 3] = a; B[y:y + h, x:x + w] = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, r])

# ---------- le fronton d'une seule pièce : 270 mm sur 422, le trou du cadran au centre (0, 134), rayon 109
t = Tole(270, 422, 512, 800); X, Y = t.X, t.Y; CY, R0 = 134., 109.
bord = [(0, 1), (60, 1), (118, 2), (126, 9), (127, 60), (124, 134), (127, 210), (126, 262), (116, 276), (100, 283), (90, 297), (84, 318), (72, 336), (64, 356), (50, 374), (36, 392), (18, 408), (0, 414)]
P = np.array(bord + [(-x, y) for x, y in bord[::-1][1:-1]], 'f4'); fin = []
for i in range(len(P)):   # le contour, lissé
    p0, p1, p2, p3 = P[i - 1], P[i], P[(i + 1) % len(P)], P[(i + 2) % len(P)]
    for u in np.linspace(0, 1, 10, endpoint=False): fin.append(.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
fin = np.array(fin); px = np.c_[(fin[:, 0] + 135) * t.pm, (422 - fin[:, 1]) * (800 * 2 / 422)]; m = np.zeros(X.shape, 'u1'); cv2.fillPoly(m, [np.round(px * 16).astype('i4')], 255, lineType=cv2.LINE_AA, shift=4); r = np.hypot(X, Y - CY); plein = (m > 127) & (r > R0 - 4); d = cv2.distanceTransform((m > 127).astype('u1'), cv2.DIST_L2, 5) / t.pm
for x, y, ro, q in ((0, 322, 31, .2), (-45, 303, 23, .9), (45, 303, 23, .4), (-23, 357, 17, .1), (24, 358, 17, .7), (0, 386, 13, .3)): t.rose(x, y, ro, q, 3.4 if ro > 20 else 2.8)
for s_ in (-1, 1):
    for x, y, a, L, l in ((s_ * 14, 290, 1.57 - s_ * 1.9, 44, 11), (s_ * 58, 322, 1.57 - s_ * .5, 32, 9), (s_ * 34, 338, 1.57 - s_ * .8, 34, 9), (s_ * 6, 366, 1.57 - s_ * .5, 30, 8), (s_ * 62, 290, 1.57 - s_ * 1.5, 46, 10), (s_ * 30, 285, 1.57 - s_ * 1.75, 60, 11), (s_ * 72, 303, 1.57 - s_ * 2.0, 40, 10), (s_ * 20, 372, 1.57 - s_ * 1.0, 26, 7), (s_ * 48, 330, 1.57 - s_ * .1, 40, 8)): t.feuille(x, y, a, L, l, courbe=s_ * .5)
    t.epi(s_ * 40, 338, 1.57 - s_ * .55, 34); t.epi(s_ * 20, 262, 1.57 - s_ * 1.42, 70); t.epi(s_ * 8, 374, 1.57 - s_ * .28, 26)
    for bas in (0, 1):   # les quatre coins autour du cadran : une rose, ses feuilles, un bouton
        y0 = 26 if bas else 243; v = 1 if bas else -1; x0 = s_ * 104; t.rose(x0, y0, 17, .5 + bas, 3.0); t.marguerite(s_ * 117, y0 + v * 27, 9, 8, .2); t.marguerite(s_ * 76, y0 - v * 8, 9, 8, .1)
        for a, L, l in ((1.57 - s_ * 1.0, 24, 7), (1.57 + s_ * 1.25, 34, 8), (1.57 + s_ * .25, 32, 7), (-1.57 + s_ * 1.0, 24, 7), (-1.57 - s_ * .9, 26, 7), (1.57 - s_ * .2, 40, 7)): t.feuille(x0, y0, a if bas else -a, L, l, .5, 1.5)
    t.tige(((s_ * 4, 262), (s_ * 40, 262), (s_ * 90, 268), (s_ * 104, 246)), 2.0, 1.3)
for i in range(3): t.petale(0, 268 + i * 3, 0, 14 - i * 3, 5, 1.0, 1.6)   # le nœud qui tient le bouquet
for s_ in (-1, 1): t.feuille(0, 270, 1.57 - s_ * 1.72, 30, 7, 1.2, 1.8, 3)
n = 72   # les perles autour de l'émail
for i in range(n): a = i * 2 * pi / n; t.petale(math.cos(a) * 118.5, CY + math.sin(a) * 118.5, 0, 3.1, 3.1, .9, 1.9)
t.z = np.maximum(t.z, 2.3 * np.exp(-((r - 112) / 1.9) ** 2)); t.z = np.maximum(t.z, 1.3 * np.exp(-((r - 124.2) / 1.0) ** 2) * (r < 127)); t.z = np.where(d < 9, np.maximum(t.z * lis(4, 9, d), 2.0 * np.exp(-((d - 2.7) / 1.5) ** 2) + .9 * np.exp(-((d - 6.4) / .8) ** 2)), t.z)
t.z += .22 * bruit(*X.shape, 5, 4) * (t.z < .35) + 1.4 * fb(*X.shape, 190, 8); t.z = g(t.z, .42 * t.pm)
c, no, ru = laiton(t, plein); a = plein.astype('f4'); c1, c2, c3, a_, n1, n2, ru = t.petit(c[..., 0], c[..., 1], c[..., 2], a, no[..., 0], no[..., 1], ru); range_(0, 0, np.dstack([c1, c2, c3]), a_, np.dstack([n1, n2]), ru)

# ---------- la lentille du balancier : 132 mm, un soleil frappé, un rang de perles
t = Tole(132, 132, 224, 224, 3); X, Y = t.X, t.Y - 66; r = np.hypot(X, Y); t.z = 9 * np.sqrt(np.maximum(0, 1 - (r / 72) ** 2)); b0 = t.z.copy(); t.z[:] = 0
for i in range(16): a = i * 2 * pi / 16; t.feuille(math.cos(a) * 9, 66 + math.sin(a) * 9, a, 30, 5.6, .4, 1.6, 4)
for i in range(16): a = (i + .5) * 2 * pi / 16; t.petale(math.cos(a) * 41, 66 + math.sin(a) * 41, a, 6, 2.6, .4, 1.4)
t.rose(0, 66, 11, .3, 3.0)
for i in range(60): a = i * 2 * pi / 60; t.petale(math.cos(a) * 54, 66 + math.sin(a) * 54, 0, 2.4, 2.4, .5, 1.5)
t.z = np.maximum(t.z, 1.7 * np.exp(-((r - 60.5) / 2.0) ** 2)); t.z = g(t.z, .35 * t.pm); re = t.z.copy(); c, _, ru = laiton(t, None, graine=21); t.z = re + b0; no = pente(t.z, t.pm, .8); a = (r < 63.5).astype('f4'); c1, c2, c3, a_, n1, n2, ru = t.petit(c[..., 0], c[..., 1], c[..., 2], a, no[..., 0], no[..., 1], ru); range_(544, 512, np.dstack([c1, c2, c3]), a_, np.dstack([n1, n2]), ru)

# ---------- le cadran : 218 mm d'émail blanc bombé, chiffres romains noirs (IIII et non IV), deux trous de remontage cerclés
Q = 4; S = 480 * Q; K = S / 224.; im = Image.new('L', (S, S), 0); dr = ImageDraw.Draw(im); pt = lambda x, y: (S / 2 + x * K, S / 2 - y * K)
def trait(l, a, x0):   # des polygones dans le repère d'un chiffre : x en travers, y vers le dehors ; a : l'heure
    for p in l: dr.polygon([pt((x + x0) * math.cos(a) + (y + 81) * math.sin(a), -(x + x0) * math.sin(a) + (y + 81) * math.cos(a)) for x, y in p], fill=255)
rect = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; H = 13.
def chiffre(k):   # (polygones, largeur)
    if k == 'I': return [rect(-2.2, -H, 2.2, H), rect(-3.7, -H, 3.7, -H + .9), rect(-3.7, H - .9, 3.7, H)], 8.0
    if k == 'V': return [[(-7.4, H), (-2.9, H), (1.6, -H), (-.4, -H)], [(6.6, H), (7.8, H), (1.0, -H), (-.2, -H)], rect(-8.6, H - .9, -1.6, H), rect(4.6, H - .9, 9.4, H)], 17.4
    return [[(-7.2, H), (-2.6, H), (7.4, -H), (2.8, -H)], [(6.0, H), (7.2, H), (-6.0, -H), (-7.2, -H)], rect(-8.6, H - .9, -1.4, H), rect(4.2, H - .9, 9.0, H), rect(-9.0, -H, -4.2, -H + .9), rect(1.4, -H, 8.6, -H + .9)], 17.4
for h, n in enumerate('XII I II III IIII V VI VII VIII IX X XI'.split()):
    L = [chiffre(k) for k in n]; tot = sum(l for _, l in L); e = min(1, 34 / tot); x = -tot * e / 2
    for p, l in L: trait([[(a * e, b) for a, b in q] for q in p], h * pi / 6, x + l * e / 2); x += l * e
for r0, w in ((98.4, .55), (103.2, .55)): dr.ellipse([*pt(-r0, r0), *pt(r0, -r0)], outline=255, width=max(1, int(w * K)))
for i in range(60):
    a = i * pi / 30; w = 1.15 if i % 5 == 0 else .42; dr.polygon([pt(x * math.cos(a) + y * math.sin(a), -x * math.sin(a) + y * math.cos(a)) for x, y in rect(-w, 98.4, w, 103.2)], fill=255)
    if i % 15 == 0: dr.polygon([pt(x * math.cos(a) + y * math.sin(a), -x * math.sin(a) + y * math.cos(a)) for x, y in ((0, 107.2), (1.9, 105.4), (0, 103.6), (-1.9, 105.4))], fill=255)
import glob
fo = [f for k in ('LiberationSerif-Italic', 'DejaVuSerif-Italic', 'DejaVuSerif.ttf', 'Serif') for f in glob.glob('/usr/share/fonts/**/*' + k + '*', recursive=True)]
if fo: f1 = ImageFont.truetype(fo[0], int(11.5 * K)); dr.text(pt(0, -34), 'à Morez', font=f1, fill=235, anchor='mm')
encre = np.asarray(im, 'f4') / 255; y, x = np.mgrid[0:S, 0:S].astype('f4'); x = (x + .5 - S / 2) / K; y = -(y + .5 - S / 2) / K; r = np.hypot(x, y)
sale = lis(.40, .86, fb(S, S, 300, 31)); jaune = lis(60, 109, r) * .5 + .5 * sale; em = np.array([.72, .69, .60]) * (1 - .20 * jaune[..., None] * np.array([.5, .8, 1.5])); ru = .13 + .16 * sale
fe = np.zeros((S, S), 'u1'); r2 = np.random.default_rng(12)
for (x0, y0, a0, L) in ((36, -22, -.6, 62), (40, -30, -1.4, 50), (-34, -20, 2.7, 40), (92, 40, 3.6, 34)):   # quelques cheveux, partis des trous et du bord
    p = [(x0, y0)]; a = a0
    for _ in range(int(L / 3)): a += r2.normal(0, .16); p.append((p[-1][0] + 3 * math.cos(a), p[-1][1] + 3 * math.sin(a)))
    cv2.polylines(fe, [np.array([pt(*q) for q in p], 'i4')], False, 255, max(1, int(.26 * K)), cv2.LINE_AA)
em = em * (1 - .55 * (fe[..., None] / 255.)); em = em * (1 - encre[..., None] * .965); z = 13 * np.sqrt(np.maximum(0, 1 - (r / 190) ** 2)); no = pente(z, K, 1.0); ec = lis(107.5, 109, r); em = em * (1 - .6 * ec[..., None])
for sx in (-1, 1):
    q = np.hypot(x - sx * 37, y + 26); an = (q > 4.6) & (q < 7.4); em[an] = np.array([.50, .33, .12]); em[q <= 4.6] = .012; carre = (np.abs(x - sx * 37) < 2.0) & (np.abs(y + 26) < 2.0); em[carre] = np.array([.22, .20, .18]); k = np.exp(-((q - 6) / .8) ** 2); no[..., 0] += np.where(an, (x - sx * 37) / 7 * (q - 6), 0); no[..., 1] += np.where(an, (y + 26) / 7 * (q - 6), 0); ru[an] = .3
a = (r < 109).astype('f4'); f = lambda v: cv2.resize(np.ascontiguousarray(v, dtype='f4'), (480, 480), interpolation=cv2.INTER_AREA); range_(544, 0, np.dstack([f(em[..., i]) for i in range(3)]), f(a), np.dstack([f(no[..., 0]), f(no[..., 1])]), f(ru))

# ---------- deux bouquets peints sur le sapin : touches épaisses, usées par les chiffons
ROSE = lambda u, v, k=0: np.array([.30, .050, .042])[None, None] * (.55 + .30 * k + .55 * np.clip(u * .6 + .5, 0, 1))[..., None] + np.array([.22, .17, .13])[None, None] * (np.clip(u - .35, 0, 1) * .9)[..., None]
BLANC = lambda u, v, k=0: np.array([.52, .47, .36])[None, None] * (.62 + .42 * np.clip(u * .5 + .5, 0, 1))[..., None]; BLEU = lambda u, v, k=0: np.array([.055, .095, .16])[None, None] * (.8 + .9 * np.clip(u * .5 + .5, 0, 1))[..., None]; OCRE = lambda u, v, k=0: np.array([.42, .24, .05])[None, None] * (.8 + .4 * np.clip(u, -1, 1))[..., None]
VERT = lambda t_, v: np.array([.040, .070, .036])[None, None] * (1.0 + 1.3 * (v > 0) + .5 * np.clip(t_, 0, 1))[..., None]
def bouquet(l, h, W, H, faire, px_, py_, graine, use=.30):
    t = Tole(l, h, W, H, 2); faire(t); a = (t.a > 0).astype('f4'); u = fb(*t.X.shape, 40, graine) * .6 + bruit(*t.X.shape, 5, graine + 5) * .4; a = a * (u > use); z = g(t.z * .05, .4 * t.pm); no = pente(z, t.pm, 1.0); v = [t.c[..., i] * (.82 + .3 * bruit(*t.X.shape, 7, graine + 7)) for i in range(3)]; c1, c2, c3, a_, n1, n2 = t.petit(*v, a, no[..., 0], no[..., 1]); k = np.maximum(a_, 1e-3); range_(px_, py_, np.dstack([c1 / k, c2 / k, c3 / k]) if False else np.dstack([c1, c2, c3]), a_, np.dstack([n1, n2]), np.full(a_.shape, .62, 'f4'))
def grand(t):
    t.rose(0, 62, 30, .2, 3, ROSE); t.rose(-52, 52, 21, .9, 2.6, BLANC); t.rose(52, 52, 21, .4, 2.6, BLANC); t.marguerite(-84, 66, 13, 9, .1, 2.2, BLEU, OCRE); t.marguerite(84, 66, 13, 9, .3, 2.2, BLEU, OCRE); t.marguerite(-26, 92, 11, 8, 0, 2, BLEU, OCRE); t.marguerite(26, 92, 11, 8, .2, 2, BLEU, OCRE)
    for s_ in (-1, 1):
        for x, y, a, L, l in ((8, 40, 1.57 - s_ * 1.95, 52, 10), (60, 66, 1.57 - s_ * .7, 38, 8), (30, 80, 1.57 - s_ * .6, 34, 8), (76, 48, 1.57 - s_ * 1.8, 46, 9), (90, 58, 1.57 - s_ * 1.2, 34, 7), (36, 36, 1.57 - s_ * 2.0, 56, 9), (4, 88, 1.57 - s_ * .25, 26, 7)): t.feuille(s_ * x, y, a, L, l, .2, 1.4, 5, s_ * .6, VERT)
        t.tige(((s_ * 6, 34), (s_ * 40, 14), (s_ * 100, 12), (s_ * 116, 40)), 1.5, .8, .2, .5, lambda u, v: VERT(u * 0, v))
def petit(t):
    t.rose(0, 48, 19, .5, 3, ROSE); t.marguerite(-34, 46, 10, 8, .1, 2, BLEU, OCRE); t.marguerite(34, 46, 10, 8, .3, 2, BLEU, OCRE)
    for s_ in (-1, 1):
        for x, y, a, L, l in ((6, 40, 1.57 - s_ * 1.8, 34, 7), (14, 58, 1.57 - s_ * .7, 26, 6), (40, 44, 1.57 - s_ * 1.6, 34, 6), (44, 50, 1.57 - s_ * 1.0, 26, 5), (3, 62, 1.57 - s_ * .2, 22, 6), (3, 34, -1.57 + s_ * .4, 24, 6)): t.feuille(s_ * x, y, a, L, l, .2, 1.4, 5, s_ * .6, VERT)
bouquet(264, 107, 512, 208, grand, 0, 816, 50); bouquet(176, 100, 480, 272, petit, 544, 752, 70)
Image.fromarray((np.clip(np.dstack([s8(A[..., :3]), A[..., 3]]), 0, 1) * 255 + .5).astype('u1')).save(f'{OUT}/cui_comtoise_diff.webp', quality=88, method=6, exact=True); Image.fromarray((np.clip(B, 0, 1) * 255 + .5).astype('u1')).save(f'{OUT}/cui_comtoise_nor_gl.webp', quality=90, method=6)
