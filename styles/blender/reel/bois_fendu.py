"""Deux images du bois de chauffage, calculées : le bout scié d'un rondin de sapin, et la face fendue à la hache.
Le bout : des cernes de trois à quatre millimètres, le bois d'été sombre et net, le cœur décentré, une grande fente de séchage et des petites en étoile, les traits du passe-partout, l'écorce autour.
La face : les mêmes cernes vus en long, des éclats qui ne sont pas tous au même niveau, des fibres arrachées, un nœud.
Sortie : bout_bois et fendu_bois, en couleur (_diff) et en relief (_nor_gl). Usage : python bois_fendu.py <dossier>"""
import sys, numpy as np
from PIL import Image
OUT = sys.argv[-1]; al = np.random.default_rng(1943)
lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / np.where(np.abs(np.subtract(b, a)) < 1e-9, 1e-9, np.subtract(b, a)), 0, 1))
melange = lambda a, b, t: a + (b - a) * t[..., None]
S = lambda *c: np.array(c, 'f8') / 255

def grille(ny, nx, r=al): return r.random((ny, nx))
def lit(g, y, x):
    """Bruit lisse lu en (y, x), en cases ; il se répète."""
    ny, nx = g.shape; i, j = np.floor(y).astype(int), np.floor(x).astype(int); a, b = y - i, x - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); G = lambda p, q: g[p % ny, q % nx]
    return (G(i, j) * (1 - b) + G(i, j + 1) * b) * (1 - a) + (G(i + 1, j) * (1 - b) + G(i + 1, j + 1) * b) * a
def fbm(g, y, x, n=4):
    s = t = 0; k = .5
    for o in range(n): s = s + k * lit(g, y * 2 ** o + 7.3 * o, x * 2 ** o + 3.1 * o); t += k; k *= .5
    return s / t

# les cernes, du cœur au bord : larges au début, serrés à la fin, une année sèche de temps en temps
R = [0.]; F = []
while R[-1] < .93: q = R[-1]; R.append(q + (.040 - .020 * q) * (.72 + .56 * al.random()) * (.55 if al.random() < .12 else 1)); F.append(.45 + .55 * al.random())
R = np.array(R); F = np.array(F)
def cerne(r):
    """Le numéro du cerne, où l'on est dedans (0 à 1), et la force du bois d'été."""
    i = np.clip(np.searchsorted(R, r, 'right') - 1, 0, len(F) - 1); f = np.clip((r - R[i]) / (R[i + 1] - R[i]), 0, 1); return i, f, F[i] * lis(.45, .90, f) * (1 - lis(.965, 1., f))
def relief(h, px):
    """Du relief (en mètres) à l'image des pentes ; px : la taille d'un point."""
    gy, gx = np.gradient(h, px); n = np.stack([-gx, gy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return n * .5 + .5
def ecrit(nom, c, n, taille):
    for a, k, q in ((c, 'diff', 88), (n, 'nor_gl', 90)): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).resize(taille, Image.LANCZOS).save(f'{OUT}/{nom}_{k}.webp', quality=q, method=6)

def bout(N=1024, rayon=.112):
    y, x = np.mgrid[0:N, 0:N]; X = ((x + .5) / N - .5) / .485; Y = -((y + .5) / N - .5) / .485; ro = np.hypot(X, Y); th = np.arctan2(Y, X); T = th / (2 * np.pi) + .5; px = rayon / .485 / N
    g = grille(64, 64); g2 = grille(256, 256); g3 = grille(16, 16); g4 = grille(8, 8)
    cx, cy = .09 * (1 - np.clip(ro, 0, 1)), -.06 * (1 - np.clip(ro, 0, 1)); r = np.hypot(X - cx, Y - cy); a = np.arctan2(Y - cy, X - cx)
    r = r * (1 + .030 * np.sin(2 * a + .7) + .018 * np.sin(3 * a + 2.1) + .012 * np.sin(5 * a)) + .016 * (lit(g3, Y * 4 + 9, X * 4 + 9) - .5) + .006 * (lit(g, Y * 18 + 30, X * 18 + 30) - .5)
    i, f, ete = cerne(r)
    ete = ete * (.65 + .7 * lit(g3, T * 16, r * 3))   # le bois d'été s'épaissit d'un côté
    c = melange(np.broadcast_to(S(201, 170, 127), (N, N, 3)), S(136, 93, 58), np.clip(ete, 0, 1) * .80)
    c = c * melange(np.ones((N, N, 3)), np.array([.90, .82, .73]), lis(.62, .38, r + .05 * lit(g3, T * 16, r * 2)))   # le bois de cœur, plus roux
    c = c * (.93 + .14 * lit(g2, T * 256, r * 7))[..., None] * (.90 + .20 * lit(g2, Y * 95 + 120, X * 95 + 120))[..., None]   # rayons, pores
    bleu = lis(.55, .75, lit(g4, 0 * T + 2, T * 8 + .2) + .25 * (lit(g3, Y * 3 + 8, X * 3 + 8) - .5)) * lis(.42, .66, r); c = c * melange(np.ones((N, N, 3)), np.array([.70, .74, .79]), bleu * .75)   # le bleu des résineux, par coins
    gris = lis(.35, .75, fbm(g3, Y * 2.2 + 5, X * 2.2 + 5)); c = melange(c, (c.mean(-1, keepdims=True) * np.array([.98, .93, .85])), .30 + .38 * gris); c = c * (.80 + .30 * fbm(g3, Y * 3 + 2, X * 3 + 11))[..., None]
    h = -.00022 * (1 - ete) + .00010 * lit(g2, Y * 110 + 120, X * 110 + 120)
    # le passe-partout : des traits presque parallèles, par paquets, un peu courbes
    d = X * np.cos(.5) + Y * np.sin(.5) + .10 * (X * -np.sin(.5) + Y * np.cos(.5)) ** 2; k = d * 34 + .8 * lit(g, Y * 3 + 9, X * 3 + 9); m = np.floor(k); q = k - m; t = al.random(200); T1 = t[(m.astype(int) + 90) % 200]
    trait = lis(0, .25, q) * (1 - lis(.3, 1., q)) * (T1 > .35) * T1; h = h - .00034 * trait; c = c * (1 - .13 * trait)[..., None]
    # les fentes : une grande, du bord vers le cœur, et des petites en étoile, larges au milieu
    creux = np.zeros((N, N))
    def fente(a0, r0, r1, w, ouvert, gr):
        nonlocal creux; b = a0 + .10 * (lit(gr, 0 * r + 3, r * 4) - .5) + .035 * (lit(gr, 0 * r + 5, r * 22) - .5); da = np.angle(np.exp(1j * (a - b))); e = np.abs(da) * np.maximum(r, .02); u = np.clip((r - r0) / (r1 - r0), 0, 1); l = w * (u ** .7 * (1.05 - (1 - ouvert) * u ** 3) if ouvert else 4 * u * (1 - u)); creux = np.maximum(creux, (1 - lis(l * .45, l + .0045, e)) * (np.abs(da) < 1.2) * (r > r0) * (r < r1) * np.clip(l / .010, 0, 1))
    fente(-1.95, .03, .99, .021, 1, grille(8, 64))
    for a0, r0, r1, w in ((.35, .02, .62, .0085), (1.25, .10, .52, .0060), (2.45, .04, .80, .0100), (-.75, .16, .70, .0065), (3.05, .30, .74, .0050), (.95, .50, .90, .0050), (-1.25, .45, .86, .0045), (1.85, .55, .92, .0050)): fente(a0, r0, r1, w, 0, grille(8, 64))
    c = melange(c, S(38, 27, 19), creux * .92); h = h - .0030 * creux
    # l'écorce : un filet sombre, le liber roux, puis l'écorce brune qui s'écaille
    b = ro + .012 * (lit(g, T * 64, 0 * T + 5) - .5) + .012 * (lit(g3, T * 16, 0 * T + 5) - .5); liber = lis(.918, .928, b); ec = lis(.945, .956, b); e = fbm(g2, T * 256, ro * 60, 3); cE = melange(np.broadcast_to(S(62, 47, 36), (N, N, 3)), S(104, 80, 60), lis(.35, .7, e))
    c = melange(c, S(123, 80, 52), liber); c = melange(c, cE, ec); c = c * (1 - .55 * lis(.012, 0, np.abs(b - .923)))[..., None]; h = h + ec * (.0010 + .0022 * (e - .5)) - .0012 * lis(.010, 0, np.abs(b - .923)) - .004 * lis(.985, 1.02, b)
    ecrit('bout_bois', c, relief(h, px), (512, 512)); return c, h

def fendu(W=2048, H=1024, rayon=.112, long=.50):
    y, x = np.mgrid[0:H, 0:W]; u = (x + .5) / W; v = 1 - 2 * (y + .5) / H; d = np.abs(v); px = long / W; cote = (v > 0) * 1.
    n = lambda ny, nx: grille(ny, nx); g = n(64, 64); g1 = n(1024, 8); gf = n(1024, 32); gx = n(8, 8); gl = n(8, 4)
    # la fente suit le fil : elle quitte le cœur et y revient, et contourne un nœud
    kx, kv = (u - .69 + .5) % 1 - .5, v - .42; kn = np.hypot(kx * long / rayon * .62, kv) / .115; tour = np.exp(-(np.maximum(kn - 1, 0) / 1.1) ** 2) * (kn > 0)
    fil = v + .035 * (lit(gl, 0 * u + 1, u * 4) - .5) * 2 + .010 * (lit(gx, 0 * u + 3, u * 8) - .5) * 2 + .11 * np.sign(kv) * tour * np.exp(-np.abs(kv) * 4) * (1 - lis(0, .2, np.abs(kx)))
    dc = .02 + .11 * lit(gl, 0 * u + 2, u * 4) ** 1.6; r = np.sqrt(fil ** 2 + dc ** 2 * (1 - np.clip(np.abs(fil), 0, 1)) ** 2) + .004 * (lit(gx, 0 * u + 5 + 2 * cote, u * 8) - .5); i, f, ete = cerne(np.clip(r, 0, .999)); ligne = i + 60 * cote
    c = melange(np.broadcast_to(S(211, 176, 129), (H, W, 3)), S(150, 104, 65), np.clip(ete * .62, 0, 1)); c = c * melange(np.ones((H, W, 3)), np.array([.91, .83, .74]), lis(.60, .36, r))
    # les fibres : longues, fines ; chaque cerne s'est arraché à sa propre hauteur
    fi = lit(gf, fil * 330 + 500, u * 32); fi2 = lit(g1, fil * 120 + 500, u * 8); c = c * (.86 + .28 * fi)[..., None] * (.90 + .20 * fi2)[..., None]
    pal = lambda k, m, am: am * (lit(n(256, m), (ligne * k).astype('f8'), u * m) - .5); sous = np.floor(f * 3)
    haut = pal(1, 4, .0046) + .5 * pal(1, 8, .0030); z = np.random.default_rng(8).random((256, 8)); haut = haut + .0011 * (lit(z, (ligne * 3 + sous) % 256, u * 8) - .5) + .00022 * (fi - .5) + .0006 * ete
    # des esquilles : de longues lames claires, soulevées d'un bout, l'ombre dessous
    for _ in range(26):
        x0, v0, l, w, s = al.random(), al.random() * 1.7 - .85, .10 + .22 * al.random(), .006 + .014 * al.random(), al.choice([-1, 1]); t = ((u - x0) * s) % 1 / l; m = t < 1; e = fil - v0 - .03 * (t - .3) * (al.random() - .5); bord = w * (1 - np.clip(t, 0, 1) ** 2); la = m * lis(bord, bord * .55, np.abs(e)); haut = haut + la * .0022 * np.clip(t, 0, 1) ** .6; omb = m * lis(bord * 2.6, bord, np.abs(e + bord * .8)) * (1 - la) * np.clip(t * 1.6, 0, 1); c = melange(c * (1 + .13 * la)[..., None], S(74, 50, 32), .55 * omb)
    # le nœud
    k = lis(1.05, .80, kn); ck = melange(np.broadcast_to(S(118, 72, 42), (H, W, 3)), S(74, 44, 27), .5 + .5 * np.sin(kn * 17 + 3 * lit(g, v * 20 + 30, u * 40))); c = melange(c, ck, k * .92); c = c * (1 - .45 * lis(.16, 0, np.abs(kn - 1)))[..., None]; haut = haut * (1 - k) + k * .0016 * (1 - kn ** 2) - .0008 * lis(.14, 0, np.abs(kn - 1))
    c = c * (1 - .34 * lis(.022, .004, np.abs(fil)))[..., None]   # la moelle
    # le gris du dehors, par longues traînées, et l'écorce sur les deux bords
    gris = lis(.38, .72, fbm(n(16, 4), v * 5 + 8, u * 4, 4)); c = melange(c, c.mean(-1, keepdims=True) * np.array([.98, .92, .84]), .26 + .36 * gris) * (.80 + .32 * fbm(n(16, 4), v * 4 + 8, u * 4, 3))[..., None]
    b = d + .022 * (lit(gx, 0 * u + 1 + 3 * cote, u * 8) - .5) + .010 * (lit(n(4, 64), 0 * u + 1 + cote, u * 64) - .5); li = lis(.925, .937, b); ec = lis(.952, .964, b); c = melange(c, S(118, 76, 49), li); c = melange(c, S(66, 50, 38) * (.8 + .4 * fi2)[..., None], ec); haut = haut - .0012 * lis(.012, 0, np.abs(b - .930)) - .0015 * ec
    ecrit('fendu_bois', c, relief(haut, px), (1024, 512)); return c, haut

if __name__ == '__main__': bout(); fendu()
