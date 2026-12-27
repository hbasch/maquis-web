"""Couche la neige le long des branches d'épicéa.

La neige tombée sur une branche s'amasse d'abord sur la tige et sur le départ des ramilles, en un long coussin ; elle s'arrête là où les ramilles plient.
Celle d'atlas_epicea.py se posait partout sauf sur la tige : vue de côté, une branche portait des galets blancs sans lien entre eux.
La même neige se voit de côté, sur la carte debout qui longe la tige : elle y a la même longueur et les mêmes coupures, comptées depuis la pointe.
On ne touche qu'à la hauteur de neige (transparence de rameaux_n.webp) des trois palmes et de cette carte ; le relief des aiguilles ne change pas.
La hauteur reste un rang : au seuil s, la neige couvre une part 1 - s de la branche.

Usage : python3 neige_branches.py <assets/reel>   (une seule fois : le fichier s'en souvient)"""
import sys, cv2, numpy as np
from PIL import Image
d = sys.argv[1]; rng = np.random.default_rng(41)
CASE = dict(A=(0, 0, 2048, 960), B=(0, 960, 1448, 736), C=(1448, 960, 600, 480), Ac=(0, 1696, 1400, 352))   # comme dans sapins.js
CADRE = dict(A=(-.02, 2.06, -.525, .475), B=(-.02, 1.428, -.368, .368), C=(-.012, .738, -.30, .30), Ac=(-.02, 2.06, -.34, .10))
LONG = dict(A=2.04, B=1.41, C=.725)
AXE = dict(A=[[0, 0], [.12, .003], [.35, -.006], [.75, -.015], [1.2, -.049], [1.65, -.099], [2.05, -.146]], B=[[0, 0], [.13, .001], [.35, .012], [.65, .020], [.95, .056], [1.2, .112], [1.425, .157]], C=[[0, 0], [.06, 0], [.18, -.003], [.34, -.011], [.52, -.031], [.735, -.074]])
im = Image.open(f'{d}/rameaux_n.webp')
if b'neige_branches' in (im.info.get('exif') or b''): sys.exit('déjà fait')
N = np.asarray(im.convert('RGBA')).copy(); A = np.asarray(Image.open(f'{d}/rameaux.webp').convert('RGBA'))[..., 3].astype('f4') / 255
g = lambda a, s: cv2.GaussianBlur(a.astype('f4'), (0, 0), s)
def bruit(h, w, px, py):   # des taches de px sur py points
    r = rng.normal(0, 1, (int(h / py) + 4, int(w / px) + 4)).astype('f4'); b = cv2.resize(r, (int(r.shape[1] * px), int(r.shape[0] * py)), interpolation=cv2.INTER_CUBIC); return b[int(py):int(py) + h, int(px):int(px) + w]
# les coupures du coussin, en millimètres depuis la pointe : communes aux trois palmes et à leur vue de côté
COUP = .8 * bruit(4, 2200, 330, 1)[2] + .35 * bruit(4, 2200, 90, 1)[2]; COUP -= COUP.mean()
for n in 'ABC':
    X, Y, w, h = CASE[n]
    x0, x1, y0, y1 = CADRE[n]; e = w / (x1 - x0) / 1000   # points par millimètre
    a = A[Y:Y + h, X:X + w]; v = N[Y:Y + h, X:X + w, 3].astype('f4') / 255; dens = g(cv2.dilate(g(a, 6 * e), np.ones((int(22 * e) | 1,) * 2)), 14 * e)
    x = x0 + (np.arange(w) + .5) / w * (x1 - x0); y = y1 - (np.arange(h) + .5) / h * (y1 - y0); ax = np.interp(x, *np.array(AXE[n]).T); t = y[:, None] - ax[None]
    # la demi-largeur de la branche de chaque côté de la tige, lue sur la photo
    larg = []
    for c in (1, -1): m = (dens > .22) & (t * c > 0); q = np.where(m.any(0), (np.abs(t) * m).max(0), .01); larg.append(cv2.GaussianBlur(q[None].astype('f4'), (0, 0), 60 * e)[0])
    W = np.where(t > 0, larg[0][None], larg[1][None]) + 1e-3; k = np.abs(t) / W
    # le coussin : plein sur la tige, il s'avance sur les ramilles et s'arrête par paquets ; par endroits le vent l'a fait tomber
    tas = g(v, 5 * e); fin = v - g(v, 16 * e); long = np.interp((LONG[n] - x) * 1000, np.arange(2200), COUP)[None]; paquet = bruit(h, w, 120 * e, 90 * e); grain = bruit(h, w, 30 * e, 30 * e)
    H = 1.05 * (1 - np.minimum(k, 1.1) ** 1.1) + .38 * tas + .55 * fin * np.clip(k * 2.6 - .7, 0, 1) + .17 * long + .15 * paquet + .06 * grain + .30 * np.minimum(dens, .8); H = g(H, 1.9 * e)
    m = dens > .16; r = np.sort(H[m]); R = np.interp(H, r[::97], np.linspace(0, 1, len(r[::97]))) * np.clip((dens - .10) / .16, 0, 1)
    bord = np.clip((x - .05) / .10, 0, 1)[None] * np.clip((x[-1] - .03 - x) / .06, 0, 1)[None]; R = np.clip(R * bord, 0, 1); N[Y:Y + h, X:X + w, 3] = (R * 255 + .5).astype('u1')
    if n == 'A': cote = np.where(np.abs(t) < .045, 1, 0).astype('f4'); COTE = (x, cv2.GaussianBlur(((R * cote).sum(0) / np.maximum(cote.sum(0), 1))[None].astype('f4'), (0, 0), 14 * e)[0])
    print(n, 'demi-largeurs', larg[0].max().round(3), larg[1].max().round(3), 'neige au seuil .65 :', (R > .65).mean().round(3), flush=True)
# vue de côté : le même coussin, posé sur le dessus des ramilles
X, Y, w, h = CASE['Ac']; x0, x1, z0, z1 = CADRE['Ac']; ex, ez = w / (x1 - x0), h / (z1 - z0); a = A[Y:Y + h, X:X + w]; d2 = g(a, 5); haut = np.where(d2.max(0) > .30, (d2 > .30).argmax(0), h).astype('f4'); haut = cv2.GaussianBlur(np.minimum(haut, h * .62)[None], (0, 0), 7)[0]
x = x0 + (np.arange(w) + .5) / w * (x1 - x0); L = np.interp(x, *COTE); z = (haut[None] + 3 * bruit(4, w, 46, 1)[2][None] - np.arange(h)[:, None]) / ez / .030 + .05 * bruit(h, w, 9, 9)
fins = g(a, 1.6); hf = np.where(fins.max(0) > .30, (fins > .30).argmax(0), h).astype('f4'); hf = np.clip(hf, haut - .010 * ez, haut + .022 * ez); zf = (hf[None] - np.arange(h)[:, None]) / ez / .030
H = (L[None] + .04 - .42 * np.maximum(z, 0) ** 1.6) * np.clip((zf + .55) / .30, 0, 1) * (1 - .75 * np.clip(-zf / .5, 0, 1) * np.clip(fins * 1.4, 0, 1)) * np.clip((h * .60 - haut[None]) / (h * .06), 0, 1); plein = np.clip(cv2.GaussianBlur((d2.max(0) > .30).astype('f4')[None], (0, 0), 14) * 3 - 2, 0, 1)
plein = plein * np.clip((np.arange(h)[:, None] - 1) / 9, 0, 1); R = np.clip(g(np.clip(H * plein, 0, 1), 1.0), 0, 1); N[Y:Y + h, X:X + w, 3] = (R * 255 + .5).astype('u1'); print('de côté, part de la tige sous la neige au seuil .65 :', (L > .65).mean().round(2))
ex = Image.Exif(); ex[0x010E] = 'neige_branches'; Image.fromarray(N).save(f'{d}/rameaux_n.webp', quality=90, method=6, exact=True, exif=ex)
