#!/usr/bin/env python3
"""La photo du groupe, juillet 1943 : d'une image du jeu, un tirage des années quarante.

  python3 tirage.py <image du jeu, 3 pour 2> <sortie.webp>

Un appareil à soufflet tenu par un berger qui n'a jamais pris de photo : un peu de travers, un doigt au bord de l'objectif. Un film qui voit le rouge
très sombre et le bleu clair, deux ans dans une boîte de fer : des poussières, une rayure. Le papier a sa marge blanche et son bord dentelé.
"""
import sys
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

W, H, MARGE, ANGLE = 1200, 800, 34, 1.3   # l'image tirée, la marge du papier, l'appareil penché (degrés)
al = np.random.default_rng(1943)


def flou(a, r):
    return np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 1) * 255)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255


def doux(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


im = Image.open(sys.argv[1]).convert('RGB')
im = im.rotate(-ANGLE, Image.BICUBIC)
k = .955                                    # on recadre dans l'image tournée
w, h = im.size
im = im.crop((int(w * (1 - k) / 2), int(h * (1 - k) * .62), int(w * (1 + k) / 2), int(h * (1 - k) * .62 + h * k))).resize((W, H), Image.LANCZOS)
a = (np.asarray(im, np.float32) / 255) ** 2.2
g = a @ np.array([.08, .52, .40], np.float32)   # un film orthochromatique d'amateur : presque aveugle au rouge, la peau et la rouille y sont sombres
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
rx, ry = (x / W - .5) * 1.5, y / H - .5
r = np.hypot(rx, ry)

# le doigt du berger, tout contre l'objectif : une ombre ronde, sans bord
d = np.hypot((x - W * 1.015) / (W * .115), (y - H * .955) / (H * .215))
g *= 1 - .90 * (1 - doux(.45, 1.15, d))
g *= 1 - .52 * doux(.42, .95, r)            # les coins plus sombres

# le négatif : noirs bouchés, blancs qui bavent un peu
g = g / np.percentile(g, 99.4)
hal = flou(np.clip(g - .72, 0, 1), 9)
g = np.clip(g + .55 * hal, 0, 1.4)
g = 1 - np.exp(-1.75 * g ** .83)
g = np.clip((g - .030) / .84, 0, 1)
g = g * .72 + doux(0, 1, g) * .28           # du contraste au milieu

# une optique simple : nette au centre, molle sur les bords
n1, n2 = flou(g, .8), flou(g, 2.6)
m = doux(.42, .92, r)
g = n1 * (1 - m) + n2 * m
g += .10 * (g - flou(g, 5))                 # le révélateur accroche les contours

gr = flou(al.normal(.5, .19, (H, W)).astype(np.float32), .75) - .5
g += gr * (.16 + .20 * np.sqrt(np.clip(g * (1 - g), 0, 1)))

# poussières et rayures du négatif : elles sortent en blanc (poussière) ou en noir (rayure de l'émulsion)
tr = Image.new('L', (W, H), 0)
D = ImageDraw.Draw(tr)
for _ in range(46):
    px, py, s = al.uniform(0, W), al.uniform(0, H), al.uniform(.4, 1.5)
    D.ellipse((px - s, py - s, px + s, py + s), fill=int(al.uniform(70, 210)))
for _ in range(5):
    p = np.cumsum(np.vstack([[al.uniform(60, W - 60), al.uniform(40, H - 40)], al.normal(0, 4.2, (9, 2)) + al.normal(0, 3.2, (1, 2))]), 0)
    D.line([tuple(q) for q in p], fill=int(al.uniform(90, 170)), width=1)
x0 = W * .312
D.line([(x0 + 2.2 * np.sin(t * .011) + t * .012, t) for t in range(0, H, 6)], fill=88, width=1)
g = np.clip(g, 0, 1)
g = g + (1 - g) * np.asarray(tr.filter(ImageFilter.GaussianBlur(.5)), np.float32) / 255 * .72

# le papier : blanc cassé, noirs chauds
PW, PH = W + 2 * MARGE, H + 2 * MARGE
p = np.ones((PH, PW), np.float32)
b = MARGE
fil = np.clip(g, 0, 1)
p[b:b + H, b:b + W] = fil
p[b - 2:b, b - 1:b + W + 1] = p[b + H:b + H + 2, b - 1:b + W + 1] = .80
p[b - 1:b + H + 1, b - 2:b] = p[b - 1:b + H + 1, b + W:b + W + 2] = .80
fibre = flou(al.normal(.5, .16, (PH, PW)).astype(np.float32), 1.6) - .5
p = np.clip(p + fibre * .05, 0, 1)
noir, blanc = np.array([25, 22, 20], np.float32), np.array([238, 231, 215], np.float32)
c = noir + (blanc - noir) * p[..., None]

# le bord dentelé : des coups de lame irréguliers, à la machine
def dent(n, larg):
    t = np.linspace(0, 1, n + 1)
    t[1:-1] += al.uniform(-.22, .22, n - 1) / n
    v = (np.arange(n + 1) % 2) * al.uniform(7, 12, n + 1) + al.uniform(0, 2.6, n + 1) + 1
    return t * larg, v


def cote(points):
    """Tout ce qui est du bon côté d'un bord ; les quatre se recouvrent, les coins restent nets."""
    q = Image.new('L', (PW * 2, PH * 2), 0)
    ImageDraw.Draw(q).polygon(points, fill=255)
    return q


L2, H2, nx, ny = PW * 2, PH * 2, 118, 80
(t1, v1), (t2, v2), (t3, v3), (t4, v4) = dent(nx, L2), dent(nx, L2), dent(ny, H2), dent(ny, H2)
mas = cote([(0, H2)] + list(zip(t1, v1)) + [(L2, H2)])
for q in (cote([(0, 0)] + list(zip(t2, H2 - 1 - v2)) + [(L2, 0)]), cote([(L2, 0)] + list(zip(v3, t3)) + [(L2, H2)]), cote([(0, 0)] + list(zip(L2 - 1 - v4, t4)) + [(0, H2)])):
    mas = ImageChops.darker(mas, q)
mas = mas.resize((PW, PH), Image.LANCZOS)
o = Image.fromarray(np.uint8(np.clip(c, 0, 255))).convert('RGBA')
o.putalpha(mas)
o.save(sys.argv[2], quality=80, alpha_quality=90, method=6)
print(sys.argv[2], o.size)
