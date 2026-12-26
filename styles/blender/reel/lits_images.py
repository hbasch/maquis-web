"""Les lits de l'abri, vus à un mètre : deux rameaux d'épicéa fraîchement coupés et une litière de paille, photographiés à plat.
Les rameaux sont ceux d'epicea.py, aiguille par aiguille, mais deux fois et demie plus serrés en pixels que sur les arbres ; la paille, trois mille brins couchés, se répète sans couture.
coupe.webp   : couleur et transparence ; deux rameaux, 0,60 m sur 0,30 chacun
coupe_n.webp : relief (rouge, vert), et ce qui est dessus ou dessous (bleu)
paille_diff.webp, paille_nor_gl.webp : la litière, 0,60 m de côté
Usage : python3 lits_images.py <assets/reel> <travail>"""
import sys, math, os, numpy as np, bpy, cv2, epicea as E
from PIL import Image
OUT, W = sys.argv[-2], sys.argv[-1]; rng = np.random.default_rng(1943); E.OUT = W; T = 2048; PX = 1024
nz = E.nz; g = lambda a, s: cv2.GaussianBlur(a.astype('f4'), (0, 0), s); s8 = lambda c: np.clip(np.where(c <= .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055), 0, 1)
CADRE = (-.02, .58, -.150, .150); COTE = .60


def paille(n=3000):
    """Des brins de blé battu : aplatis, cassés, tous les sens, plutôt couchés les uns sur les autres. Ceux qui sortent du carré rentrent par l'autre bord."""
    V, F, C, o = [], [], [], 0
    for i in range(n):
        l = rng.uniform(.05, .34) if i % 4 else rng.uniform(.02, .07); r = rng.uniform(.0013, .0024); p = rng.uniform(0, COTE, 2); a = rng.uniform(0, 2 * math.pi) if i % 3 else rng.normal(.6, .35); z = .030 * (i / n) + rng.uniform(0, .004); k = 7 if l > .1 else 4; t = np.linspace(-.5, .5, k)
        c = rng.normal(0, .5) * l; casse = rng.random() < .30; v = np.abs(t - rng.uniform(-.2, .2)) * rng.normal(0, .7) if casse else c * t * t * 2; d = np.array([math.cos(a), math.sin(a)]); q = np.array([-d[1], d[0]])
        P = np.c_[p + np.outer(t * l, d) + np.outer(v * l * (1 if casse else 1), q), z + .004 * np.cos(t * 5 + i) + rng.normal(0, .035) * t * l]; D = nz(np.gradient(P, axis=0)); u = nz(np.cross(D, [0, 0, 1.])); w = np.cross(u, D); ton = np.clip(rng.normal(.5, .20) + (.25 if rng.random() < .1 else 0) - .45 * (rng.random() < .12), 0, 1)
        m = 6; an = np.arange(m) * 2 * math.pi / m; A = [P + (u * math.cos(x) + w * math.sin(x) * .55) * r for x in an]
        for dx in (-COTE, 0, COTE):
            for dy in (-COTE, 0, COTE):
                M = P + [dx, dy, 0]
                if M[:, 0].max() < -.02 or M[:, 0].min() > COTE + .02 or M[:, 1].max() < -.02 or M[:, 1].min() > COTE + .02: continue
                V.append(np.concatenate([x + [dx, dy, 0] for x in A])); C.append(np.tile(np.c_[ton + .10 * np.cos(np.arange(k) * 2.1 + i)], (m, 1))); i_, j_ = np.meshgrid(np.arange(k - 1), np.arange(m), indexing='ij'); i_, j_ = i_.ravel(), j_.ravel(); j2 = (j_ + 1) % m; a_, b_, c_, d_ = j_ * k + i_, j2 * k + i_, j2 * k + i_ + 1, j_ * k + i_ + 1; F.append(np.r_[np.c_[a_, b_, c_], np.c_[a_, c_, d_]] + o); o += k * m
    c = np.clip(np.concatenate(C), 0, 1); vieux, blond = np.array([.105, .078, .044]), np.array([.40, .295, .150]); col = vieux * (1 - c) + blond * c; return np.concatenate(V), np.concatenate(F), np.c_[col, np.ones(len(col))]


def rd(n): i = bpy.data.images.load(f'{W}/{n}.exr'); return np.array(i.pixels[:], 'f4').reshape(i.size[1], i.size[0], 4)[::-1]
def etale(rgb, a):   # la couleur déborde du contour, sinon un liseré noir de loin
    M = a[..., None]; num, den = rgb * M, M.copy()
    for s in (2, 5, 12, 30, 80): b, q = g(rgb * M, s), g(a, s)[..., None]; k = (den < .6) * .05; num, den = num + b * k, den + q * k
    return num / np.maximum(den, 1e-4)


C, N = np.zeros((T, T, 4), 'f4'), np.zeros((T, T, 3), 'f4'); N[..., :2] = .5; N[..., 2] = 1
for j, (l, o) in enumerate((((.525, .172), dict(serre=1.75, pend=.35, vide=.10)), ((.52, .165), dict(serre=1.65, pend=.25, vide=.14)))):
    n = f'coupe{j}'
    if not os.path.exists(f'{W}/{n}_n.exr') or '--neuf' in sys.argv: ob = E.modele(E.branche(*l, **o)); E.photo(n, ob, 'd', *CADRE, T, PX, 64); E.efface(ob)
    c, no = rd(f'{n}_c'), rd(f'{n}_n'); pz = rd(f'{n}_p'); a = np.clip(c[..., 3], 0, 1); k = np.maximum(a, 1e-3)[..., None]; rgb = c[..., :3] / k; v = no[..., :3] / k * 2 - 1; v[v[..., 2] < 0] *= -1; v /= np.linalg.norm(v, axis=2, keepdims=True) + 1e-6
    z = (pz[..., 2] / k[..., 0] - .5) * 2; m = (a > .5).astype('f4'); e = T / .60 / 1000; loc = lambda r: g(z * m, r * e) / (g(m, r * e) + 1e-3); dessus = np.clip((g(z * m, 1.2 * e) / (g(m, 1.2 * e) + 1e-3) - loc(18)) / .012, -1, 1)
    vert = np.clip((rgb[..., 1] / np.maximum(rgb[..., 0], 1e-5) - 1.) * 6, 0, 1); rgb = rgb * (1 + vert * (1.9 * np.exp(.55 * dessus) - 1))[..., None]
    C[j * PX:(j + 1) * PX] = np.dstack([s8(etale(rgb, a)), a]); N[j * PX:(j + 1) * PX] = np.dstack([(v[..., 0] * a) * .5 + .5, (-v[..., 1] * a) * .5 + .5, np.clip(.5 + .5 * dessus, 0, 1) * a + 1 - a]); print(n, 'couverture', a.mean().round(3), 'couleur', rgb[a > .5].mean(0).round(4), flush=True)
A = (np.clip(C, 0, 1) * 255 + .5).astype('u1'); B = (np.clip(N, 0, 1) * 255 + .5).astype('u1')
Image.fromarray(A).save(f'{OUT}/coupe_diff.webp', quality=86, method=6, exact=True); Image.fromarray(B).save(f'{OUT}/coupe_nor_gl.webp', quality=88, method=6)
if '--paille' in sys.argv:
    if not os.path.exists(f'{W}/paille_n.exr') or '--neuf' in sys.argv:
        V, F, c = paille(); ob = [E.maille('paille', V, F, c), E.maille('fond', np.array([[-.1, -.1, -.004], [COTE + .1, -.1, -.004], [COTE + .1, COTE + .1, -.004], [-.1, COTE + .1, -.004]]), np.array([[0, 1, 2], [0, 2, 3]]), np.tile([.030, .024, .017, 1], (4, 1)))]; E.photo('paille', ob, 'd', 0, COTE, 0, COTE, 1024, 1024, 64); E.efface(ob)
    c, no, pz = rd('paille_c'), rd('paille_n'), rd('paille_p'); v = no[..., :3] * 2 - 1; v /= np.linalg.norm(v, axis=2, keepdims=True) + 1e-6; h = np.clip(((pz[..., 2] - .5) * 2 + .004) / .044, 0, 1); print('paille', c[..., :3].mean((0, 1)).round(3))
    Image.fromarray((s8(c[..., :3]) * 255 + .5).astype('u1')).save(f'{OUT}/paille_diff.webp', quality=86, method=6); Image.fromarray((np.clip(np.dstack([v[..., 0] * .5 + .5, v[..., 1] * .5 + .5, h]), 0, 1) * 255 + .5).astype('u1')).save(f'{OUT}/paille_nor_gl.webp', quality=88, method=6)
