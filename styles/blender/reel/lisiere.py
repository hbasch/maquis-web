# lisiere.py <meres.glb> : le bord d'une chevelure tirée en arrière était coupé net sur le front, comme un bonnet.
# Le bleu de COLOR_0, libre sur les cheveux, dit maintenant à quelle distance du bord on se trouve (0 au bord, 255 à quatorze millimètres) : la matière (reel/peau.js) y éclaircit les mèches une à une, et les racines peintes sur la peau prennent le relais.
# Seuls comptent les bords qui touchent la peau ; un chignon garde le sien. Le fichier est corrigé sur place ; le repasser ne change plus rien. À passer après poids.py et couture.py.
import sys, json, struct, numpy as np
b = bytearray(open(sys.argv[1], 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = 20 + n + 8; T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
place = {q['mesh']: (np.array(q.get('scale', [1, 1, 1])), np.array(q.get('translation', [0, 0, 0]))) for q in J['nodes'] if 'mesh' in q}; noms = {m['name']: i for i, m in enumerate(J['meshes'])}
def vue(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype('<' + T[a['componentType']]); k = K[a['type']]
    return np.ndarray((a['count'], k), t, b, B + v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * k, t.itemsize)), a.get('normalized')
att = lambda m, nom: J['meshes'][noms[m]]['primitives'][0]['attributes'][nom]
def points(m): P, q = vue(att(m, 'POSITION')); s, t = place[noms[m]]; return P.astype(float) / (32767. if q else 1) * s + t
for m in [m for m in noms if m.endswith('_cheveux')]:
    P, C = points(m), vue(att(m, 'COLOR_0'))[0]; I = vue(J['meshes'][noms[m]]['primitives'][0]['indices'])[0].reshape(-1, 3).astype(int)
    _, g = np.unique(P.round(5), axis=0, return_inverse=True); g = g.ravel(); X = np.zeros((g.max() + 1, 3)); X[g] = P; t = g[I]
    ar, nb = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0, return_counts=True); bord = np.unique(ar[(nb == 1) & (ar[:, 0] != ar[:, 1])])
    peau = np.concatenate([points(m[:-8] + k) for k in ('_visage', '_peau') if m[:-8] + k in noms]); bord = np.array([k for k in bord if np.sqrt(((peau - X[k]) ** 2).sum(1).min()) < .009])
    loin = np.array([np.sqrt(((X[bord] - p) ** 2).sum(1).min()) for p in X]); C[:, 2] = np.round(255 * np.clip(loin[g] / .014, 0, 1)); print(m, len(bord), 'points au bord,', int((loin < .014).sum()), 'points dans la lisière')
open(sys.argv[1], 'wb').write(b)
