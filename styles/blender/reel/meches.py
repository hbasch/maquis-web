"""Le sens des mèches, point par point, écrit dans la couleur des cheveux (vert et bleu de COLOR_0) : la lumière glisse en travers des brins, elle ne se pose pas dessus comme sur un feutre.
Il est lu dans l'image des cheveux elle-même : un brin court en travers du plus fort changement de clair et de sombre. Les petites bandes du bord suivent leur propre longueur.
Lu par reel/peau.js, `CHEVEU`. Usage, après tout changement de coupe (se relance sans dommage) : python3 blender/reel/meches.py assets/reel/hommes_jeu.glb [essai.glb]"""
import sys, os, numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
COUPES = {'Robert': 'short02', 'Marcel': 'short02', 'Boby': 'short01', 'Susz': 'short01', 'Leon': 'short01', 'Inconnu': 'short01', 'Weygand': 'short04'}   # comme TENUES dans reel/peau.js
A0, B0 = np.array([0, -.6, -.8]), np.array([0, .8, -.6])   # vers l'arrière et vers le bas : c'est là que vont les cheveux d'un homme ; le sens se range dans la demi-sphère autour de A0, vu depuis X et B0
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def champ(image, s=9):   # l'angle double du brin, en chaque point de l'image
    im = np.asarray(Image.open(image).convert('RGBA')).astype(np.float32) / 255; a, g = im[..., 3], im[..., 1]; G = lambda x, s: cv2.GaussianBlur(x, (0, 0), s)
    d = (g - G(g * a, 6) / (G(a, 6) + 1e-3)) * (cv2.erode(a, np.ones((9, 9))) > .5); x, y = cv2.Sobel(d, cv2.CV_32F, 1, 0), cv2.Sobel(d, cv2.CV_32F, 0, 1); c, q = y * y - x * x, -2 * x * y; r = [0, 0]
    for s in (s, 3 * s, 9 * s): f = 1e-3 ** (s > 9) * (s > 0); r[0] = r[0] + f * G(c, s); r[1] = r[1] + f * G(q, s)   # hors des mèches, le sens des plus proches
    return r
def sens(P, F, u, c, q):
    n = len(P); lien = np.arange(n)
    def chef(i):
        while lien[i] != i: lien[i] = lien[lien[i]]; i = lien[i]
        return i
    for t in F:
        a, b, d = (chef(i) for i in t); lien[b] = a; lien[chef(d)] = chef(a)
    ile = np.array([chef(i) for i in range(n)]); h, l = c.shape; m = u[F].mean(1); px = np.clip((m * [l, h]).astype(int), 0, [l - 1, h - 1]); th = .5 * np.arctan2(q[px[:, 1], px[:, 0]], c[px[:, 1], px[:, 0]]); D = np.stack([np.cos(th), np.sin(th)], 1)
    for i in np.unique(ile):   # une bande étroite : le long d'elle-même
        k = np.where(ile == i)[0]; w = u[k] - u[k].mean(0); e, v = np.linalg.eigh(w.T @ w)
        if len(k) < 60:
            for t in np.where(ile[F[:, 0]] == i)[0]: z = u[k] - m[t]; p = np.exp(-(z ** 2).sum(1) / .02 ** 2)[:, None]; z = z - (z * p).sum(0) / p.sum(); D[t] = np.linalg.eigh((z * p).T @ z)[1][:, 1] if len(k) > 4 else v[:, 1]
    e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; a, b = u[F[:, 1]] - u[F[:, 0]], u[F[:, 2]] - u[F[:, 0]]; det = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]
    T = unit(((e1 * b[:, 1:] - e2 * a[:, 1:]) * D[:, :1] + (e2 * a[:, :1] - e1 * b[:, :1]) * D[:, 1:]) / det); aire = np.linalg.norm(np.cross(e1, e2), axis=1)[:, None]
    _, v = np.unique(np.round(P * 1e4).astype(int), axis=0, return_inverse=True); v = v.reshape(-1); M = np.zeros((v.max() + 1, 3, 3)); W = np.einsum('ij,ik->ijk', T * aire, T)   # la moyenne d'axes sans sens : le grand axe de leur somme
    for k in range(3): np.add.at(M, v[F[:, k]], W)
    lien = np.unique(np.sort(np.concatenate([v[F[:, [0, 1]]], v[F[:, [1, 2]]], v[F[:, [2, 0]]]]), 1), axis=0); M /= np.trace(M, axis1=1, axis2=2)[:, None, None] + 1e-12   # deux mèches voisines se fondent : à la couture des deux moitiés de l'image, un trait clair traversait la tête
    for _ in range(6): S = M.copy(); k = np.ones(len(M)); np.add.at(S, lien[:, 0], M[lien[:, 1]]); np.add.at(S, lien[:, 1], M[lien[:, 0]]); np.add.at(k, lien[:, 0], 1); np.add.at(k, lien[:, 1], 1); M = S / k[:, None, None]
    T = np.linalg.eigh(M)[1][:, :, 2][v]; return T * np.where(T @ A0 < 0, -1, 1)[:, None]
if __name__ == '__main__':
    R = os.path.dirname(os.path.abspath(sys.argv[1])); g = Glb(sys.argv[1]); C = {n: champ(f'{R}/chev_{n}.webp') for n in set(COUPES.values())}
    for qui, coupe in COUPES.items():
        A, P, F = g.maille(qui + '_cheveux'); u = A['TEXCOORD_0'].astype(float); u = u / 65535 if u.max() > 2 else u; T = sens(P, F, u, *C[coupe]); K = A['COLOR_0'].copy(); K[:, 1] = np.round((T[:, 0] * .5 + .5) * 255); K[:, 2] = np.round((T @ B0 * .5 + .5) * 255)
        g._m(qui + '_cheveux')[0]['primitives'][0]['attributes']['COLOR_0'] = g._ajoute(K, 34962, 'VEC4', True); print(qui, coupe, len(P), 'sens moyen', T.mean(0).round(2))
    g.sauve(sys.argv[2] if len(sys.argv) > 2 else sys.argv[1])
