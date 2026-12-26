"""Les taches que MakeHuman a cuites au creux des manches de la chemise rayée (casualsuit03) : de l'ombre de plis qui n'existent plus, qu'on lisait comme de la saleté.
python3 habits_taches.py <hab_casualsuit03_d.webp> : à passer une fois après habits_tex.py. Chaque ligne repart des deux bords sains ; le décalage des rayures d'un bord à l'autre est cherché."""
import sys, numpy as np; from PIL import Image
def comble(a, x0, x1, y0, y1, doux=3, D=9):
    y = np.arange(y0 - 14, y1 + 14); m = slice(12, -12); L, R = (a[y, u:v].mean((1, 2)) for u, v in ((x0 - 4, x0 - 1), (x1 + 1, x1 + 4)))
    ecart = lambda d: np.var(np.interp(y + d, y, R)[m] - L[m]); d = min(np.arange(-D, D + .01, .5), key=ecart)
    G, H = a[y, x0 - 4:x0 - 1].mean(1), a[y, x1 + 1:x1 + 4].mean(1); o = a.copy()
    for j in range(y0, y1 + 1):
        w = min(1, (j - y0 + 1) / doux, (y1 - j + 1) / doux)
        for i in range(x0 - 1, x1 + 2):
            t = (i - x0 + 2) / (x1 - x0 + 4); o[j, i] = a[j, i] * (1 - w) + w * np.array([(1 - t) * np.interp(j - t * d, y, G[:, c]) + t * np.interp(j + (1 - t) * d, y, H[:, c]) for c in range(3)])
    return o
f = sys.argv[-1]; a = np.asarray(Image.open(f).convert('RGB'), 'f4')
a = comble(a, 712, 746, 592, 621); a = comble(a, 820, 855, 763, 815, 3, 3); a = comble(a.transpose(1, 0, 2), 623, 651, 101, 117, 3, 3).transpose(1, 0, 2)
Image.fromarray(np.clip(a + .5, 0, 255).astype('u1')).save(f, quality=90, method=6)
