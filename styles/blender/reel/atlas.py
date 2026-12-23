"""Atlas des rameaux : couleur et transparence d'un côté ; normale, hauteur de neige de l'autre. Usage : python3 atlas.py <travail> <assets/reel>"""
import sys, bpy, cv2, numpy as np
W, OUT = sys.argv[-2], sys.argv[-1]; rd = lambda n: (lambda i: np.array(i.pixels[:], 'f4').reshape(i.size[1], i.size[0], 4)[::-1])(bpy.data.images.load(f'{W}/{n}.exr')); s8 = lambda c: (np.clip(np.where(c <= .0031308, 12.92 * c, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055), 0, 1) * 255 + .5).astype('u1')
rng = np.random.default_rng(3); C, N = [], []; ext = np.load(f'{W}/poses.npz')['ext']
for f in (0, 1, 2):
    c, n, p = rd(f'{f}dc'), rd(f'{f}dn'), rd(f'{f}dp'); a = np.clip(c[..., 3], 0, 1); k = np.maximum(a, 1e-3)[..., None]; rgb = c[..., :3] / k; nor = (n[..., :3] / k) * 2 - 1
    nor[nor[..., 2] < 0] *= -1   # aiguilles vues par-dessous : on garde le côté qui regarde dehors
    # bouche les trous : la couleur des aiguilles s'étale hors du contour, sinon liseré noir de loin
    M = a[..., None]; col = rgb * M; acc, wt = col.copy(), M.copy()
    for r in (3, 9, 27, 81):
        b, w = cv2.GaussianBlur(col, (0, 0), r), cv2.GaussianBlur(M[..., 0], (0, 0), r)[..., None]; acc += b * (wt < .5) * .02; wt2 = w * (wt < .5) * .02; wt = wt + wt2
    rgb = acc / np.maximum(wt, 1e-4)
    # neige : elle tient là où les aiguilles sont serrées, par paquets, et déborde un peu
    d = cv2.GaussianBlur(a, (0, 0), 7); d2 = cv2.GaussianBlur(a, (0, 0), 22); bruit = sum(cv2.resize(rng.normal(0, 1, (s, s)).astype('f4'), a.shape[::-1], interpolation=cv2.INTER_CUBIC) * w for s, w in ((9, .5), (22, .3), (60, .16)))
    h = np.clip(d * .75 + d2 * .75 + bruit * .13 - (.42 if f == 2 else .28), 0, 1); h = h * np.clip(d * 6 - .5, 0, 1); hs = cv2.GaussianBlur(h.astype('f4'), (0, 0), 2.2)
    C.append(np.dstack([s8(rgb), (a * 255).astype('u1')])); N.append(np.dstack([((nor[..., 0] * .5 + .5) * a + .5 * (1 - a)), ((nor[..., 1] * .5 + .5) * a + .5 * (1 - a)), hs, np.ones_like(a)])); print(f, 'couverture', a.mean().round(3), 'neige', hs.mean().round(3), 'couleur', rgb[a > .5].mean(0).round(3))
pose = lambda L: np.vstack([np.hstack(L[:2]), L[2]]); A, B = pose(C), (np.clip(pose(N), 0, 1) * 255).astype('u1')
from PIL import Image
Image.fromarray(A).save(f'{OUT}/rameaux.webp', quality=88, method=6, exact=True); Image.fromarray(B[..., :3]).save(f'{OUT}/rameaux_n.webp', quality=90, method=6)
v = A[..., :3] * (A[..., 3:] / 255.) + 120 * (1 - A[..., 3:] / 255.); sn = np.clip((B[..., 2:3] / 255. - .25) * 8, 0, 1); v2 = v * (1 - sn) + 235 * sn; Image.fromarray(np.vstack([v, v2, np.repeat(B[..., 2:3], 3, 2)]).astype('u1')).save(f'{W}/vue.jpg')
