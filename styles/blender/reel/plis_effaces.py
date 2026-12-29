"""Ôte des images de relief des pantalons les plis peints d'un jean serré (MakeHuman), et garde les coutures, les poches et le grain : les plis sont maintenant de vrais plis de drap (drap_pantalon.py). La veste, les pulls et la chemise, dans les mêmes images, ne bougent pas.
Une seule fois, sur les images d'avant : python3 plis_effaces.py <hommes_jeu.glb> <dossier des images> <dossier de sortie>"""
import sys, os, numpy as np, cv2; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
LOTS = {'casualsuit03': ['Weygand_bas', 'Robert_bas', 'Boby_bas'], 'casualsuit05': ['Marcel_bas', 'Susz_bas', 'Inconnu_bas'], 'casualsuit02': ['Leon_bas']}
if __name__ == '__main__':
    g = Glb(sys.argv[1])
    for nom, qui in LOTS.items():
        f = f'hab_{nom}_n.webp'; I = cv2.imread(f'{sys.argv[2]}/{f}', -1)[..., :3]; H, W = I.shape[:2]; k = np.zeros((H, W), 'u1'); autre = np.zeros((H, W), 'u1')
        for n in g.noms():
            if not n.endswith(('_bas', '_haut')): continue
            a, p, t = g.maille(n); uv = a['TEXCOORD_0'][:, :2].astype(float) / 65535
            if n not in qui and (n.endswith('_bas') or n[:-5] not in {'casualsuit03': ['Susz'], 'casualsuit05': ['Weygand'], 'casualsuit02': ['Marcel', 'Boby']}[nom]): continue
            for q in np.round(uv[t] * [W, H]).astype(np.int32): cv2.fillConvexPoly(k if n in qui else autre, q, 255)
        k = cv2.dilate(k, np.ones((61, 61), 'u1')) & ~cv2.dilate(autre, np.ones((13, 13), 'u1')); n = I.astype('f4') / 127.5 - 1; z = np.maximum(n[..., 0], .2); s = np.stack([n[..., 2] / z, n[..., 1] / z], -1); q = np.clip(np.round(s * 90 + 128), 0, 255).astype('u1'); m = np.stack([cv2.GaussianBlur(cv2.medianBlur(q[..., c], 11).astype('f4'), (0, 0), 1.6) for c in (0, 1)], -1); m = (m - 128) / 90; r = s - m; r = r * np.minimum(1, .55 / np.maximum(np.abs(r).max(-1, keepdims=True), 1e-6)); w = cv2.GaussianBlur((k > 0).astype('f4'), (0, 0), 3)[..., None]; s2 = s * (1 - w) + r * w
        v = np.stack([np.ones((H, W), 'f4'), s2[..., 1], s2[..., 0]], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True); o = np.clip(np.round((v + 1) * 127.5), 0, 255).astype('u1'); o = np.where(w > 0, o, I); cv2.imwrite(f'{sys.argv[3]}/{f}', o, [cv2.IMWRITE_WEBP_QUALITY, 88]); print(f, 'pente', np.abs(s[k > 0]).mean().round(3), '->', np.abs(s2[k > 0]).mean().round(3), os.path.getsize(f'{sys.argv[2]}/{f}'), '->', os.path.getsize(f'{sys.argv[3]}/{f}'), 'octets')
