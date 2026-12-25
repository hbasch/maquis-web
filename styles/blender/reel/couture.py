# couture.py <personnages.glb> : le visage et la peau du corps sont deux pièces cousues à la base du cou, et l'ombre peinte (COLOR_0, rouge) n'y avait pas la même force.
# Un trait net faisait le tour du cou. De chaque côté, elle rejoint maintenant la moyenne des deux, sur cinq centimètres.
# Le fichier est corrigé sur place ; le repasser ne change plus rien. À passer après poids.py : hommes_jeu.glb, soldats.glb, meres.glb.
import sys, json, struct, numpy as np
b = bytearray(open(sys.argv[1], 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = 20 + n + 8; T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
place = {q['mesh']: (np.array(q.get('scale', [1, 1, 1])), np.array(q.get('translation', [0, 0, 0]))) for q in J['nodes'] if 'mesh' in q}; noms = {m['name']: i for i, m in enumerate(J['meshes'])}
def vue(m, nom):   # le tableau d'un attribut, dans le fichier même
    a = J['accessors'][J['meshes'][noms[m]]['primitives'][0]['attributes'][nom]]; v = J['bufferViews'][a['bufferView']]; t = np.dtype('<' + T[a['componentType']]); k = K[a['type']]
    return np.ndarray((a['count'], k), t, b, B + v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * k, t.itemsize)), a.get('normalized')
def points(m): P, q = vue(m, 'POSITION'); s, t = place[noms[m]]; return P.astype(float) / (32767. if q else 1) * s + t
for n in [m[:-7] for m in noms if m.endswith('_visage') and m[:-7] + '_peau' in noms]:
    A, Z = points(n + '_visage'), points(n + '_peau'); Ca, Cz = vue(n + '_visage', 'COLOR_0')[0], vue(n + '_peau', 'COLOR_0')[0]
    bas = np.where(A[:, 1] < A[:, 1].min() + .08)[0]; D = np.linalg.norm(A[bas][:, None] - Z[None], axis=2); j = D.argmin(1); k = D[np.arange(len(bas)), j] < 4e-4; i, j = bas[k], j[k]; ecart = Cz[j, 0].astype(float) - Ca[i, 0]
    for X, C, s in ((A, Ca, .5), (Z, Cz, -.5)):
        d = np.linalg.norm(X[:, None] - A[i][None], axis=2); w = 1 / np.maximum(d, 1e-4) ** 4; t = np.clip(d.min(1) / .055, 0, 1); C[:, 0] = np.round(np.clip(C[:, 0] + s * (w * ecart).sum(1) / w.sum(1) * (1 - t * t * (3 - 2 * t)), 0, 255))
    print(n, len(i), 'points de couture, écart moyen', round(float(np.abs(ecart).mean())), '->', round(float(np.abs(Cz[j, 0].astype(float) - Ca[i, 0]).mean()), 1), 'sur 255')
open(sys.argv[1], 'wb').write(b)
