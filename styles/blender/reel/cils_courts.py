"""Les cils des soldats et du blessé : deux fois trop longs chez les soldats, et jamais découpés en poils ; vus de près, des éclats noirs sur la paupière.
Ramenés à la longueur de ceux des camarades (tenues.py fait pareil), et le bleu dit la hauteur au-dessus du bord de la paupière, de 0 à 3 mm (comme dans poids.py) : la matière (reel/peau.js) n'en garde qu'un trait et quelques poils.
Se relance sans dommage : python3 blender/reel/cils_courts.py assets/reel/soldats.glb"""
import sys, os, numpy as np; from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import *
def ecrit(g, i, col, v):   # des colonnes d'un tableau, sur place
    a = g.J['accessors'][i]; w = g.J['bufferViews'][a['bufferView']]; t = np.dtype('<' + TYPES[a['componentType']]).itemsize; pas = w.get('byteStride') or t * LARGE[a['type']]; o = w.get('byteOffset', 0) + a.get('byteOffset', 0) + col * t
    for k in range(len(v)): b = v[k].tobytes(); g.B[o + k * pas:o + k * pas + len(b)] = b
if __name__ == '__main__':
    f = sys.argv[1]; g = Glb(f)
    for n in sorted(x[:-5] for x in g.noms() if x.endswith('_cils')):
        m, nd = g._m(n + '_cils'); A, P, I = g.maille(n + '_cils'); V = g.maille(n + '_visage')[1]; d, i = cKDTree(V).query(P); at = m['primitives'][0]['attributes']
        if d.mean() > .00045:
            P = P + (V[i] - P) * .55; q = np.clip(np.round((P - nd.get('translation', [0, 0, 0])) / nd.get('scale', [1, 1, 1]) * 32767), -32767, 32767).astype('<i2'); a = g.J['accessors'][at['POSITION']]; assert a['componentType'] == 5122
            ecrit(g, at['POSITION'], 0, q); a['min'], a['max'] = [int(x) for x in q.min(0)], [int(x) for x in q.max(0)]; print(n, 'longueur moyenne', round(d.mean() * 1000, 2), '->', round(cKDTree(V).query(P)[0].mean() * 1000, 2), 'mm')
        if A['COLOR_0'][:, 2].max(): continue
        E = np.unique(np.sort(np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]), 1), axis=0); M = P[E] * 1000; h = np.zeros((len(P), 1), 'u1')
        for k, (x, y, _) in enumerate(P * 1000):
            s, e = M[(M[:, 0, 0] * x > 0) & (M[:, :, 0].min(1) - 1e-6 <= x) & (x <= M[:, :, 0].max(1) + 1e-6)].transpose(1, 0, 2); D = e[:, 0] - s[:, 0]; h[k] = round(min(1, (y - (s[:, 1] + np.clip((x - s[:, 0]) / np.where(np.abs(D) > 1e-6, D, 1), 0, 1) * (e[:, 1] - s[:, 1])).min()) / 3) * 255)
        ecrit(g, at['COLOR_0'], 2, h); print(n, 'hauteur : moyenne', h.mean().round(), 'plus haute', h.max())
    g.sauve(f)
