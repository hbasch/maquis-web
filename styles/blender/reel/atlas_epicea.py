"""Pose la neige sur la branche d'épicéa de epicea.py et range les vues dans deux images de 2048 px.
rameaux.webp   : couleur, et transparence
rameaux_n.webp : relief des aiguilles (rouge, vert), clarté du dessous (bleu), et hauteur de neige dans la transparence, seule voie que WebP garde intacte
La hauteur est un rang : au seuil s, la neige couvre une part 1 - s de la branche. Elle tient d'abord là où les ramilles sont serrées.
Usage : python3 atlas_epicea.py <travail> <assets/reel>"""
import sys, bpy, cv2, numpy as np, epicea as E
from PIL import Image
W, OUT = sys.argv[-2], sys.argv[-1]; rng = np.random.default_rng(12); T = 2048
CASE = dict(A=(0, 0, 2048, 960), B=(0, 960, 1448, 736), C=(1448, 960, 600, 480), F=(1448, 1440, 600, 224), Ac=(0, 1696, 1400, 352), Af=(1400, 1696, 648, 352))   # x, y (du haut), largeur, hauteur ; sapins.js a les mêmes
ECH = dict(A=985, B=1000, C=800, F=800, Ac=673, Af=648)   # pixels par mètre
TIGE = (1448, 1664, 600, 32)   # écorce pleine, pour les tiges en volume
g = lambda a, s: cv2.GaussianBlur(a.astype('f4'), (0, 0), s); s8 = lambda c: np.clip(np.where(c <= .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055), 0, 1)


def rd(n): i = bpy.data.images.load(f'{W}/{n}.exr'); return np.array(i.pixels[:], 'f4').reshape(i.size[1], i.size[0], 4)[::-1]


def bruit(h, w, pas):   # taches de la taille pas, en pixels
    r = rng.normal(0, 1, (int(h / pas) + 3, int(w / pas) + 3)).astype('f4'); b = cv2.resize(r, (int(r.shape[1] * pas), int(r.shape[0] * pas)), interpolation=cv2.INTER_CUBIC); return b[int(pas):int(pas) + h, int(pas):int(pas) + w]


def neige(n, a, pz):
    """La neige suit les ramilles : un petit bourrelet sur chacune, qui rejoint son voisin là où elles sont serrées ; les aiguilles les plus hautes percent au bord."""
    (x0, x1, y0, y1), (h, w) = E.CADRE[n], a.shape; ex, ey = w / (x1 - x0), h / (y1 - y0); e = ex / 1000; L = np.zeros((h, w), 'f4')
    for P, _ in AXES[n]:
        d = np.diff(P, axis=0); plat = np.clip(1 - np.abs(d[:, 2]) / (np.linalg.norm(d, axis=1) + 1e-9) * 1.5, 0, 1); q = (np.c_[(P[:, 0] - x0) * ex, (y1 - P[:, 1]) * ey] * 16).astype(int)
        for i in range(len(d)):
            if plat[i] > .05: cv2.line(L, tuple(map(int, q[i])), tuple(map(int, q[i + 1])), float(plat[i]), max(1, int(3 * e)), cv2.LINE_AA, 4)
    R = g(L, 6.5 * e); R /= np.percentile(R[a > .5], 90); d2 = g(a, 18 * e); m = (a > .5).astype('f4'); z = (pz - .5) * 2; pic = np.clip((z - g(z * m, 7 * e) / (g(m, 7 * e) + 1e-3)) / .008, -1, 1) * m
    H = .62 * np.minimum(R, 1.6) + .18 * d2 + .07 * bruit(h, w, 240 * e) + .13 * bruit(h, w, 95 * e) + .13 * bruit(h, w, 40 * e) + .05 * bruit(h, w, 18 * e); H = g(H, 2.6 * e) - .06 * g(pic, 1.2 * e)
    v = np.sort(H[d2 > .30]); return np.clip(np.interp(H, v[::97], np.linspace(0, 1, len(v[::97]))) * np.clip((d2 - .10) / .22, 0, 1), 0, 1)


# les mêmes branches que dans epicea.py : mêmes tirages au sort, dans le même ordre
AXES = {}
for n, l, o in (('A', (2.0, .60), dict(serre=1.22)), ('B', (1.41, .47), dict(serre=1.18, vide=.24)), ('C', (.72, .33), dict(serre=1.2, pend=.6, vide=.10))): r = E.branche(*l, **o); E.aiguilles(r); AXES[n] = r.axes
def profil(n, a):
    """La même neige vue de côté, sur les cartes verticales : un bourrelet bombé posé sur le dessus des ramilles, coupé par endroits."""
    (x0, x1, z0, z1), (h, w) = E.CADRE[n], a.shape; ex, ez = w / (x1 - x0), h / (z1 - z0); d = g(a, 5); haut = np.where(d.max(0) > .30, (d > .30).argmax(0), h).astype('f4'); haut = cv2.GaussianBlur(np.minimum(haut, h * .62)[None], (0, 0), 9)[0]
    lx = .75 * bruit(4, w, ex * .34)[2] + .25 * bruit(4, w, ex * .07)[2]; L = np.interp(lx, np.sort(lx), np.linspace(.12, 1, w)); z = (haut[None] - np.arange(h)[:, None]) / ez / .034 + .10 * bruit(h, w, 9) * .5
    H = (L[None] - .45 * np.maximum(z, 0) ** 1.5) * np.clip((z + .62) / .35, 0, 1) * np.clip((h * .60 - haut[None]) / (h * .06), 0, 1); return g(np.clip(H * np.clip(cv2.GaussianBlur((d.max(0) > .30).astype('f4')[None], (0, 0), 14) * 3 - 2, 0, 1), 0, 1), 1.0)


C, N = np.zeros((T, T, 4), 'f4'), np.zeros((T, T, 4), 'f4'); N[..., :2] = .5
for n, (x, y, w, h) in CASE.items():
    c, no = rd(f'{n}_c'), rd(f'{n}_n'); a = np.clip(c[..., 3], 0, 1); k = np.maximum(a, 1e-3)[..., None]; rgb = c[..., :3] / k; v = no[..., :3] / k * 2 - 1
    v = {'d':v, 'c':np.dstack([v[..., 0], v[..., 2], -v[..., 1]]), 'f':np.dstack([v[..., 1], v[..., 2], v[..., 0]])}['d' if len(n) == 1 else n[1]]; v[v[..., 2] < 0] *= -1; v /= np.linalg.norm(v, axis=2, keepdims=True) + 1e-6
    # la couleur des aiguilles s'étale hors du contour, sinon un liseré noir de loin
    # de loin, seules les grandes différences restent : les ramilles du dessus sont plus claires, les creux entre elles plus sombres ; et la vraie clarté d'une aiguille (un vingtième de la lumière)
    z = {'d':2, 'c':1, 'f':0}['d' if len(n) == 1 else n[1]]; pr = (rd(f'{n}_p')[..., z] / k[..., 0] - .5) * (2 if z != 1 else -2); m = (a > .5).astype('f4'); e = ECH[n] / 1000; loc = lambda r: g(pr * m, r * e) / (g(m, r * e) + 1e-3)
    dessus = np.clip((g(pr * m, 2.5 * e) / (g(m, 2.5 * e) + 1e-3) - loc(26)) / .014, -1, 1); vert = np.clip((rgb[..., 1] / np.maximum(rgb[..., 0], 1e-5) - 1.) * 6, 0, 1); rgb = rgb * (1 + vert * (2.0 * np.exp(.62 * dessus) - 1))[..., None]
    M = a[..., None]; num, den = rgb * M, M.copy()
    for s in (2, 5, 12, 30, 80): b, q = g(rgb * M, s), g(a, s)[..., None]; k2 = (den < .6) * .05; num, den = num + b * k2, den + q * k2
    rgb = num / np.maximum(den, 1e-4); H = neige(n, a, rd(f'{n}_p')[..., 2] / k[..., 0]) if n in AXES else profil(n, a) if n == 'Ac' else np.zeros_like(a)
    if n == 'F': H = np.clip(g(a, 9) * 1.5 - .45 + .3 * bruit(h, w, 60), 0, 1) * .75
    s_ = (slice(y, y + h), slice(x, x + w)); C[s_] = np.dstack([s8(rgb), a]); N[s_] = np.dstack([(v[..., 0] * a) * .5 + .5, (-v[..., 1] * a) * .5 + .5, np.clip(g(a, 20 * ECH[n] / 1000), 0, 1), H])
    print(n, 'couverture', a.mean().round(3), 'couleur', rgb[a > .5].mean(0).round(4), 'neige à .55 :', (H > .55).mean().round(3), flush=True)
x, y, w, h = TIGE; e = bruit(h, w, 5) * .10 + bruit(h, w, 23) * .16; C[y:y + h, x:x + w] = np.dstack([s8(np.array([.105, .078, .056]) * np.clip(1 + e, .5, 1.6)[..., None]), np.ones((h, w))]); gy, gx = np.gradient(g(e, 1.2)); N[y:y + h, x:x + w] = np.dstack([.5 - gx * 2, .5 - gy * 2, np.ones((h, w)), np.zeros((h, w))])
A, B = (np.clip(C, 0, 1) * 255 + .5).astype('u1'), (np.clip(N, 0, 1) * 255 + .5).astype('u1')
Image.fromarray(A).save(f'{OUT}/rameaux.webp', quality=86, method=6, exact=True); Image.fromarray(B).save(f'{OUT}/rameaux_n.webp', quality=88, method=6, exact=True); np.save(f'{W}/hauteur.npy', B[..., 3])

# ---------- épreuve : la même lumière que dans le jeu, à plat, pour juger la neige avant de monter les arbres
if '--vue' in sys.argv:
    x, y, w, h = CASE['A']; c = (A[y:y + h, x:x + w, :3] / 255.) ** 2.2; al = A[y:y + h, x:x + w, 3:] / 255.; H = g(B[y:y + h, x:x + w, 3] / 255., 1.2); nr = B[y:y + h, x:x + w, :2] / 127.5 - 1; res = []; L = np.array([-.62, -.35, .55]); L /= np.linalg.norm(L)
    for s in (.50, .65, .80):
        e = (H - s) / (1.02 - s); ep = np.sqrt(np.clip(e, 0, 1)) * .030 * 985; gx, gy = cv2.Sobel(ep, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(ep, cv2.CV_32F, 0, 1, ksize=3) / 8; nn = np.dstack([-gx, -gy, np.ones_like(gx)]); nn /= np.linalg.norm(nn, axis=2, keepdims=True); k = np.clip(e / .08, 0, 1)[..., None]; k = k * k * (3 - 2 * k)
        na = np.dstack([nr[..., 0] * .8, nr[..., 1] * .8, np.ones_like(gx)]); na /= np.linalg.norm(na, axis=2, keepdims=True); om = 1 - .55 * np.clip(1 + e / .45, 0, 1)[..., None] * (1 - k); lu = lambda n_: np.clip(n_ @ L, 0, 1)[..., None] * np.array([1.0, .86, .68]) * 2.6 + (.55 + .45 * n_[..., 2:]) * np.array([.42, .55, .80])
        o = c * lu(na) * om * (1 - k) + np.array([.82, .84, .87]) * lu(nn) * k; t = np.maximum(al, k); fo = np.array([.05, .065, .07]); o = o * t + fo * (1 - t); res.append(np.clip(s8(o * .62), 0, 1))
    Image.fromarray((np.vstack(res) * 255).astype('u1')).resize((1500, int(1500 * 3 * h / w)), 1).save(f'{W}/epreuve.jpg', quality=90)
