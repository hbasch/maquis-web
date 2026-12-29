"""Une jambe dans les brodequins. Sous un pantalon long, la peau et la chaussette avaient été ôtées pour alléger ; dès que le talon se lève et que l'ourlet remonte, on voyait une chaussure vide, le fond noir.
python3 jambes_bottes.py <entrée.glb> <sortie.glb> : prolonge la tige des brodequins d'un tube de laine sombre jusqu'à mi-mollet, dans la même maille (rien de plus à dessiner). Une seule fois : un fichier déjà fait porte la marque « jambe »."""
import sys, os, numpy as np; from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
SHIN, H, K = {1: 18, -1: 22}, np.array([.085, .11, .135, .16, .185, .21, .24, .275]), 18
def jambe(g, nom):
    A, P, T = g.maille(nom + '_cuir'); B = g.maille(nom + '_bas')[1]; assert not g.marque(nom + '_cuir').get('jambe'), nom + ' a déjà sa jambe'
    V, N, F, C, SI, SW = [P], [A['NORMAL'][:, :3] / 127.], [T], [A['COLOR_0'] / 255.], [A['_SI']], [A['_SW']]; o = len(P); mini = 9
    for sg in (1, -1):
        r = P[(P[:, 0] * sg > 0) & (P[:, 1] > .150) & (P[:, 1] < .2)]; c0 = (r.min(0) + r.max(0)) / 2; d0 = (r.max(0) - r.min(0)) / 2; b = B[(B[:, 0] * sg > 0) & (np.abs(B[:, 1] - .275) < .012)]; c1 = (b.min(0) + b.max(0)) / 2; th = np.arange(K) / K * 2 * np.pi; X = []
        for h in H:
            u = (h - .165) / (.275 - .165); c = c0 + (c1 - c0) * np.clip(u, 0, 1) * .8; rx, rz = np.interp(h, [.085, .16, .275], [.030, d0[0] - .006, d0[0] + .002]), np.interp(h, [.085, .16, .275], [.038, min(.050, d0[2] - .010), d0[2] * .5 + .022])
            q = np.stack([c[0] + np.cos(th) * rx, np.full(K, h), c[2] + np.sin(th) * rz], 1); s = B[(B[:, 0] * sg > 0) & (np.abs(B[:, 1] - h) < .010)]
            if len(s) > 8:   # jamais à travers le drap : quatre millimètres en dedans du point le plus proche dans cette direction
                a = np.arctan2(s[:, 2] - c[2], s[:, 0] - c[0]); l = np.hypot(s[:, 0] - c[0], s[:, 2] - c[2]); e, j = cKDTree(np.stack([np.cos(a), np.sin(a)], 1)).query(np.stack([np.cos(th), np.sin(th)], 1), k=min(6, len(s))); m = l[j].min(1) - .004; R = np.hypot(q[:, 0] - c[0], q[:, 2] - c[2]); mini = min(mini, (m - R).min()); f = np.clip(m / R, .45, 1); q[:, 0] = c[0] + (q[:, 0] - c[0]) * f; q[:, 2] = c[2] + (q[:, 2] - c[2]) * f
            X.append(q)
        X = np.array(X); n = np.cross(np.roll(X, -1, 1) - np.roll(X, 1, 1), np.gradient(X, axis=0)); n /= np.linalg.norm(n, axis=2, keepdims=True); s = np.sign((n[..., 0] * np.cos(th) + n[..., 2] * np.sin(th)).mean()); n *= s; V.append(X.reshape(-1, 3)); N.append(n.reshape(-1, 3)); i = np.arange(len(H) - 1)[:, None] * K + np.arange(K); j = np.arange(len(H) - 1)[:, None] * K + (np.arange(K) + 1) % K; f = np.concatenate([np.stack([i, i + K, j], -1), np.stack([j, i + K, j + K], -1)]).reshape(-1, 3)
        w = np.cross(X.reshape(-1, 3)[f[:, 1]] - X.reshape(-1, 3)[f[:, 0]], X.reshape(-1, 3)[f[:, 2]] - X.reshape(-1, 3)[f[:, 0]]); f = f[:, ::-1] if (w * n.reshape(-1, 3)[f[:, 0]]).sum() < 0 else f; F.append(f + o); o += len(H) * K
        ri = np.where((P[:, 0] * sg > 0) & (P[:, 1] > .150) & (P[:, 1] < .2))[0]; col = np.tile(np.median(C[0][ri], 0), (len(H) * K, 1)); col[:, 0] = np.repeat(np.interp(H, [.085, .16, .20, .275], [.25, .35, .55, .45]), K); C.append(col); a = np.zeros((len(H) * K, 4), A['_SI'].dtype); a[:, 0] = SHIN[sg]; SI.append(a); z = np.zeros((len(H) * K, 4), A['_SW'].dtype); z[:, 0] = 255; SW.append(z)
    V, N, F, C = map(np.concatenate, (V, N, F, C)); uv = A.get('TEXCOORD_0'); uv = None if uv is None else np.concatenate([uv, np.tile(uv[:1], (len(V) - len(uv), 1))]); g.remplace(nom + '_cuir', V, N, F, C, uv=uv, extras={'jambe': 1}); at = g._m(nom + '_cuir')[0]['primitives'][0]['attributes']; at['_SI'] = g._ajoute(np.concatenate(SI).astype('u1'), 34962, 'VEC4'); at['_SW'] = g._ajoute(np.concatenate(SW).astype('u1'), 34962, 'VEC4', True); print(nom, len(P), '->', len(V), 'points ; jeu le plus serré avec le drap %.1f mm' % (mini * 1000))
if __name__ == '__main__':
    g = Glb(sys.argv[1]); [jambe(g, n) for n in ('Robert', 'Marcel', 'Susz', 'Leon', 'Inconnu')]; g.sauve(sys.argv[2])
