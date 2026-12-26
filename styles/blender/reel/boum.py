# boum.py <sortie.webp> [res=512] [prof=128] : l'explosion de la charge, calculée et éclairée hors du jeu, en seize images.
# Des mottes partent en gerbes d'un trou de soixante centimètres ; chacune laisse derrière elle une traînée de poussière que l'air freine, que la turbulence roule et que le vent emporte.
# La neige du bord part au ras du sol. Tout est versé dans une grille de densité, que le soleil de la scène traverse (il s'y fait de l'ombre), puis que l'œil traverse.
# Rouge : le soleil reçu ; vert : le ciel reçu ; bleu : la part de neige ; opacité. Chaque image est cadrée sur sa propre taille, S(t) (même formule dans src/reel/boum.js).
import sys, os, time, numpy as np
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image
o = dict(a.split('=') for a in sys.argv[2:]); RES = int(o.get('res', 512)); PR = int(o.get('prof', RES // 4)); QUI = [int(v) for v in o['images'].split(',')] if 'images' in o else None
TEMPS = [.017, .05, .09, .14, .20, .28, .38, .50, .66, .88, 1.16, 1.52, 2.0, 2.7, 3.6, 4.8]
S = lambda t: .8 + 15.2 * (1 - np.exp(-(t / .22) ** .72))   # largeur de l'image, en mètres
BAS, TANGAGE = .13, np.radians(8)   # la part de l'image sous le pied de la gerbe ; l'œil regarde un peu d'en haut
SOLEIL = np.array([.880, .454, -.140]); VENT = np.array([-.51, 0., .29])   # à droite, en haut, vers l'œil
G = 9.81; al = np.random.default_rng(1943)

# ---------- un bruit doux à trois composantes, pour rouler la poussière
class Remous:
    def __init__(s, n=24): s.n = n; s.g = al.standard_normal((n, n, n, 3)).astype(np.float32)
    def __call__(s, p, e):
        q = p / e; i = np.floor(q).astype(np.int32); f = (q - i).astype(np.float32); f = f * f * (3 - 2 * f); r = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1): r = r + s.g[(i[:, 0] + a) % s.n, (i[:, 1] + b) % s.n, (i[:, 2] + c) % s.n] * ((f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2]))[:, None]
        return r
R1, R2, R3 = Remous(), Remous(), Remous()
def roule(p, age, k=1.0): a = np.minimum(age, 6.)[:, None]; m = np.array([0, .35, 0]) * a; return k * (.30 * a ** .75 * R1(p - m, 1.7) + .15 * a ** .55 * R2(p - m * 1.5, .62) + .065 * a ** .40 * R3(p, .24))
vol = lambda v0, f, t: (v0 - np.stack([0 * f, -G / f, 0 * f], 1)) * ((1 - np.exp(-f * t)) / f)[:, None] + np.stack([0 * f, -G / f, 0 * f], 1) * np.broadcast_to(t, f.shape)[:, None]   # freiné par l'air, tiré par le poids
vit = lambda v0, f, t: v0 * np.exp(-f * t)[:, None] - np.stack([0 * f, G / f * (1 - np.exp(-f * t)), 0 * f], 1)
def cone(n, th, ph): return np.stack([np.sin(th) * np.cos(ph), np.cos(th), np.sin(th) * np.sin(ph)], 1)

# ---------- ce qui part
large = lambda n, m: np.arccos(1 - al.random(n) * (1 - np.cos(np.radians(m))))   # autant dans chaque direction, jusqu'à m degrés de la verticale
NJ = 58; jth = np.concatenate([large(16, 24), large(NJ - 16, 60)]); jph = np.arange(NJ) * 2.39996 + al.uniform(-.5, .5, NJ); jv = al.uniform(14, 44, NJ) * np.cos(jth) ** .40; jm = al.uniform(.40, 1.30, NJ) ** 1.5; jn = (al.random(NJ) < .16) & (jth > .5)   # une gerbe sur six prend surtout de la neige
nc = 110; J = np.repeat(np.arange(NJ), nc); n = len(J); u = .10 + .90 * al.random(n) ** .85; e = np.radians(al.uniform(.5, 2.4, NJ))[J]
d = cone(n, jth[J] + e * al.standard_normal(n) * 1.0, jph[J] + e * al.standard_normal(n) / np.maximum(np.sin(jth[J]), .25)); MOT = dict(v=d * (jv[J] * u)[:, None], f=np.exp(al.normal(np.log(1.5), .35, n)), m=jm[J] * (1.25 - u), neige=np.where(jn[J], .55, .05), J=J)
# le corps de la gerbe : la terre du trou, plus lente, plus drue
n = 30000; th = large(n, 62); ph = al.uniform(0, 2 * np.pi, n); d = cone(n, th, ph); q = R1(d * 3.1 + 5, 1.)[:, 0]; q2 = R2(d * 7.3, 1.)[:, 0]
CORPS = dict(v=d * (al.uniform(1.0, 14, n) * (1 + .36 * q + .22 * q2) * np.cos(th) ** .7)[:, None], f=np.exp(al.normal(np.log(1.9), .4, n)), m=np.exp(.9 * q2 + .6 * q))
# la neige soulevée par le souffle, au ras du sol
n = 64000; ph = al.uniform(0, 2 * np.pi, n); cs = lambda e: np.stack([np.cos(ph) * e, 0 * ph, np.sin(ph) * e], 1); q, q2, q3 = R1(cs(1.7), 1.)[:, 1], R2(cs(4.3), 1.)[:, 1], R3(cs(11.), 1.)[:, 1]; el = np.radians(np.abs(al.normal(0, 7.5, n)) + 2 + 7 * q2.clip(0, 2) + 6 * q3.clip(0, 2)); r = (3 + 23 * al.random(n) ** 1.3) * np.exp(.30 * q + .24 * q2 + .15 * q3)
NEIGE = dict(v=np.stack([np.cos(ph) * np.cos(el), np.sin(el), np.sin(ph) * np.cos(el)], 1) * r[:, None], f=np.exp(al.normal(np.log(5.6), .38, n)), m=np.exp(1.3 * q3 + .9 * q2 - .4), neige=np.clip(.80 + .5 * R2(cs(7.), 1.)[:, 0], .15, 1.))
# la fumée de l'explosif, mêlée de terre fine : elle monte, chaude, puis reste
n = 22000; th = large(n, 50); ph = al.uniform(0, 2 * np.pi, n); d = cone(n, th, ph); q = R1(d * 2.3 + 9, 1.)[:, 0]
FUM = dict(v=d * (al.uniform(2, 17, n) * (1 + .3 * q))[:, None], f=np.exp(al.normal(np.log(3.1), .25, n)), m=np.exp(.9 * q))

K = 44; TAU = (np.arange(K)[None] + al.random((len(MOT['f']), K))) / K
def sol(p, s=.05):   # rien ne passe sous la neige : ce qui retombe s'y pose, et ne compte plus
    return p[:, 1] > -s
def etat(t):
    """Rend des lots : positions, masses, part de neige, largeur du flou (m)."""
    L = []
    # les mottes elles-mêmes
    p = vol(MOT['v'], MOT['f'], t); k = sol(p); L.append((p[k], MOT['m'][k] * np.where(jn[MOT['J']], .22, .8)[k] * np.exp(-t / .9), MOT['neige'][k] * .6, .010, 'motte'))
    # leurs traînées : la poussière lâchée en route, freinée tout de suite
    tm = min(t, 1.1); tau = (TAU ** 1.25 * tm).ravel(); i = np.repeat(np.arange(len(MOT['f'])), K); v = MOT['v'][i]; f = MOT['f'][i]
    p0 = vol(v, f, tau); w = vit(v, f, tau) * .55; age = t - tau; fd = 5.2; p = p0 + w * ((1 - np.exp(-fd * age)) / fd)[:, None] + VENT * (age ** 1.0)[:, None] * .9 - np.array([0, .42, 0]) * age[:, None]
    p = p + roule(p, age); m = MOT['m'][i] * np.exp(-tau / .38) * (tm / K) * 30 * np.exp(-age / 1.8); k = sol(p)
    for a, b, fl in ((0, .06, .018), (.06, .18, .035), (.18, .45, .065), (.45, 1.0, .11), (1.0, 2.2, .18), (2.2, 9, .28)):
        q = k & (age >= a) & (age < b)
        if q.any(): L.append((p[q], m[q], MOT['neige'][i][q], fl, 'poussiere'))
    # le corps
    age = np.full(len(CORPS['f']), t); p = vol(CORPS['v'], CORPS['f'], t); p = p + roule(p, age, .8); k = sol(p); L.append((p[k], CORPS['m'][k] * .42 * np.exp(-t / .9), np.full(k.sum(), .05), .02 + .10 * min(1, t / .6) ** .8, 'corps'))
    # la neige du souffle
    age = np.full(len(NEIGE['f']), t); p = vol(NEIGE['v'], NEIGE['f'], t) ; p[:, 1] = np.abs(p[:, 1] + (G / NEIGE['f'] - .25) * t * .9) ; p = p + roule(p, age, .85) + VENT * .5 * t; p[:, 1] = np.abs(p[:, 1]); L.append((p, NEIGE['m'] * .036 * np.exp(-t / 1.0), NEIGE['neige'], .03 + .13 * min(1, t / .5) ** .8, 'neige'))
    # la fumée
    p = vol(FUM['v'], FUM['f'], t); p[:, 1] += (G / FUM['f'] + .55) * t - .5 * np.minimum(1, t) ; age = np.full(len(p), t); p = p + roule(p, age, 1.15) + VENT * 1.15 * t; k = sol(p); L.append((p[k], FUM['m'][k] * .50 * np.exp(-t / 2.4), np.full(k.sum(), .30), .03 + .20 * min(1, t / .9) ** .8, 'fumee'))
    return L

def dessine(t):
    s = S(t); h = s / RES; dz = s * .95 / PR; c, si = np.cos(TANGAGE), np.sin(TANGAGE); D = np.zeros((RES, RES, PR), np.float32); B = np.zeros_like(D)
    # opacité par mètre pour une masse donnée : la même gerbe se dilue en grandissant
    for p, m, ne, fl, nom in etat(t):
        y = p[:, 1] * c - p[:, 2] * si; z = p[:, 2] * c + p[:, 1] * si; q = np.stack([y / h + BAS * RES, p[:, 0] / h + RES / 2, PR / 2 - z / dz], 1); i = np.floor(q).astype(np.int32); f = q - i; ok = ((i >= 0) & (i < np.array([RES, RES, PR]) - 1)).all(1); i = i[ok]; f = f[ok]; M = (m[ok] / (h * h * dz)).astype(np.float32); N = ne[ok]
        g = np.zeros(RES * RES * PR, np.float32); gb = np.zeros(RES * RES * PR, np.float32)
        for a in (0, 1):
            for b in (0, 1):
                for e_ in (0, 1): w = (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if e_ else 1 - f[:, 2]) * M; k = ((i[:, 0] + a) * RES + i[:, 1] + b) * PR + i[:, 2] + e_; g += np.bincount(k, w, RES * RES * PR).astype(np.float32); gb += np.bincount(k, w * N, RES * RES * PR).astype(np.float32)
        g = g.reshape(RES, RES, PR); gb = gb.reshape(RES, RES, PR); sg = (max(.45, fl / h), max(.45, fl / h), max(.35, fl / dz)); D += gaussian_filter(g, sg, truncate=2.6); B += gaussian_filter(gb, sg, truncate=2.6)
    KAP = .0105; ne = B / np.maximum(D, 1e-9); D *= KAP
    # le soleil, de droite à gauche ; le ciel, de haut en bas
    TS = np.empty_like(D); acc = np.zeros((RES, PR), np.float32); L = np.array([SOLEIL[0], SOLEIL[1] * c - SOLEIL[2] * si, SOLEIL[2] * c + SOLEIL[1] * si]); dy = L[1] / L[0]; dzz = -(L[2] / L[0]) * h / dz; ds = h / L[0]
    def glisse(a, d, ax):
        i = int(np.floor(d)); f = d - i; b = np.zeros_like(a)
        for j, w in ((i, 1 - f), (i + 1, f)):
            r = np.roll(a, -j, ax)
            if j > 0: r[(slice(-j, None), slice(None)) if ax == 0 else (slice(None), slice(-j, None))] = 0
            if j < 0: r[(slice(None, -j), slice(None)) if ax == 0 else (slice(None), slice(None, -j))] = 0
            b += r * w
        return b
    for x in range(RES - 1, -1, -1): TS[:, x] = np.exp(-acc - .5 * D[:, x] * ds); acc = glisse(glisse(acc + D[:, x] * ds, dy, 0), dzz, 1)
    f3 = gaussian_filter(D, (RES / 40, RES / 40, PR / 40), truncate=2); TC = np.exp(-.40 * np.cumsum(f3[::-1], 0)[::-1] * h) * .75 + .25 * np.exp(-1.1 * gaussian_filter(D, (RES / 90, RES / 90, PR / 90), truncate=2) * s * .06)
    # l'œil, de l'avant vers l'arrière
    A = 1 - np.exp(-D * dz); T = np.cumprod(1 - A, 2); V = np.concatenate([np.ones((RES, RES, 1), np.float32), T[:, :, :-1]], 2) * A; a = V.sum(2); im = np.stack([(V * TS).sum(2), (V * TC).sum(2), (V * ne).sum(2)], 2) / np.maximum(a, 1e-4)[..., None]
    return np.concatenate([im, a[..., None]], 2)[::-1]
def feuille(ims, sortie):
    """Quatre images par rangée. Hors de la gerbe, sa couleur se prolonge : sans cela, un liseré sombre court autour quand la feuille est réduite."""
    n = ims.shape[1]; F = np.zeros((4 * n, 4 * n, 4), np.uint8); u = np.clip(np.minimum(np.arange(n) + .5, n - .5 - np.arange(n)) / (n * .045), 0, 1); u = u * u * (3 - 2 * u); bord = np.outer(np.where(np.arange(n) > n * .8, np.clip((n - .5 - np.arange(n)) / (n * .012), 0, 1), u), u)
    for i, im in enumerate(ims):
        a = im[..., 3] * bord; c = im[..., :3]; w = np.maximum(a, 1e-6)[..., None]; r = c.copy()
        for s in (2, 8, 30): g = gaussian_filter(a, s)[..., None]; r = np.where(w < .06, np.where(g > 1e-4, gaussian_filter(c * a[..., None], (s, s, 0)) / np.maximum(g, 1e-4), r), r) if s == 2 else np.where((w < .06) & (gaussian_filter(a, s / 4)[..., None] < 1e-4), gaussian_filter(c * a[..., None], (s, s, 0)) / np.maximum(g, 1e-6), r)
        F[i // 4 * n:(i // 4 + 1) * n, i % 4 * n:(i % 4 + 1) * n] = (np.clip(np.concatenate([r, a[..., None]], 2), 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(F, 'RGBA').save(sortie, quality=int(o.get('q', 86)), alpha_quality=int(o.get('qa', 88)), method=6, exact=True); print(F.shape, os.path.getsize(sortie), 'octets')
if __name__ == '__main__':
    # par morceaux, sur plusieurs processeurs : boum.py a images=0,3,6 ; puis boum.py gerbe.webp morceaux=a,b,c
    if 'morceaux' in o:
        L = {}
        for m in o['morceaux'].split(','): d = np.load(m + '.npz'); L.update(zip(d['i'].tolist(), d['ims']))
        feuille(np.stack([L[i] for i in range(16)]), sys.argv[1]); sys.exit()
    t0 = time.time(); ims = []
    for i in (QUI or range(16)): ims.append(dessine(TEMPS[i])); print(i, TEMPS[i], '%.1f m' % S(TEMPS[i]), '%.1f s' % (time.time() - t0), flush=True)
    if QUI: np.savez(sys.argv[1] + '.npz', i=QUI, ims=np.stack(ims).astype(np.float32))
    else: feuille(np.stack(ims), sys.argv[1])
