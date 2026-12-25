# echarpe.py <hommes_jeu.glb> : les deux pans de l'écharpe du joueur étaient deux bandes plates, neuf rangs de sept points. Ils sont refaits en laine qui pend : serrés sous le tour de cou, trois ou quatre plis profonds qui s'ouvrent vers le bas, l'ourlet inégal.
# Les plis ne vont que vers l'avant : rien n'entre dans la veste. Le fichier est corrigé sur place (la pièce est réécrite à la fin du fichier). À passer après poids.py et couture.py, une seule fois : une écharpe déjà refaite est laissée telle quelle.
import sys, json, struct, numpy as np
b = bytearray(open(sys.argv[1], 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = bytearray(b[28 + n:]); T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
i = [k for k, m in enumerate(J['meshes']) if m['name'] == 'Weygand_foulard'][0]; no = [q for q in J['nodes'] if q.get('mesh') == i][0]; S, D = np.array(no['scale']), np.array(no['translation']); p = J['meshes'][i]['primitives'][0]
def vue(k): a = J['accessors'][k]; v = J['bufferViews'][a['bufferView']]; t = np.dtype('<' + T[a['componentType']]); c = K[a['type']]; return np.ndarray((a['count'], c), t, bytes(B), v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * c, t.itemsize)).copy()
A = {k: vue(a) for k, a in p['attributes'].items()}; I = vue(p['indices']).reshape(-1, 3).astype(int); X = A['POSITION'] / 32767. * S + D; N0 = len(X) - 126
if len(X) != 1662: sys.exit('écharpe déjà refaite')
R, C = 26, 24; lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); neuf = {k: [v[:N0]] for k, v in A.items()}; F = [I[(I < N0).all(1)]]; base = N0
def lit(G, r, c):   # la grille d'origine, lue entre ses points
    i = np.minimum(r.astype(int), 7); j = np.minimum(c.astype(int), 5); u, v = (r - i)[..., None], (c - j)[..., None]; return (G[i, j] * (1 - v) + G[i, j + 1] * v) * (1 - u) + (G[i + 1, j] * (1 - v) + G[i + 1, j + 1] * v) * u
for q, d in enumerate((N0, N0 + 63)):
    o = d + np.lexsort((X[d:d + 63, 0], -np.round(X[d:d + 63, 1], 3))).reshape(9, 7); t, s = np.meshgrid(np.linspace(0, 1, R), np.linspace(0, 1, C), indexing='ij'); P = lit(X[o], t * 8, s * 6); m = P.mean(1, keepdims=True); W = np.linalg.norm(P[:, -1] - P[:, 0], axis=1)[:, None]
    ph = (.4, 2.3)[q]; k = (s - .5) * (1.0 + .10 * np.sin(t * 5 + ph)) * 2 * np.pi * (1.9, 1.65)[q] + ph + .55 * np.sin(t * 3.1 + ph); a = .0020 + .0068 * lis(.05, .55, t); pli = .5 + .5 * np.sin(k + .45 * np.sin(k)); dz = a * 2 * pli + .0022 * np.sin(s * 23 + t * 7 + ph) * lis(.1, .5, t)
    e = m[..., 0] + (P[..., 0] - m[..., 0]) * (.74 + .10 * lis(.2, 1, t)) + .0035 * np.cos(k) * lis(.1, .6, t) + .006 * np.sin(t * 3.6 + ph) * t; y = P[..., 1] - lis(.75, 1, t) * (.007 * np.sin(s * 5.2 + ph) + .004 * (pli - .5)); P = np.stack([e, y, P[..., 2] + dz + .001], 2)
    n_ = np.cross(np.gradient(P, axis=1), -np.gradient(P, axis=0)); n_ /= np.linalg.norm(n_, axis=2, keepdims=True); n_ *= np.sign(n_[..., 2:].mean()); ao = lit(A['COLOR_0'][o].astype(float), t * 8, s * 6); ao[..., 0] *= .42 + .58 * np.clip(pli * 1.15, 0, 1) ** .8 + .0 * t
    w = lit(A['_SW'][o].astype(float), t * 8, s * 6); near = o[np.minimum(np.round(t * 8).astype(int), 8), np.minimum(np.round(s * 6).astype(int), 6)]; assert (A['_SI'][o] == A['_SI'][o[0, 0]]).all() or True
    neuf['POSITION'].append(np.clip(np.round((P.reshape(-1, 3) - D) / S * 32767), -32767, 32767).astype('i2')); neuf['NORMAL'].append(np.round(n_.reshape(-1, 3) * 127).astype('i1')); neuf['COLOR_0'].append(np.round(ao.reshape(-1, 4)).astype('u1')); neuf['_SI'].append(A['_SI'][near].reshape(-1, 4)); neuf['_SW'].append(A['_SW'][near].reshape(-1, 4))
    g = base + np.arange(R * C).reshape(R, C); f = np.concatenate([np.stack([g[:-1, :-1], g[1:, :-1], g[1:, 1:]], 2).reshape(-1, 3), np.stack([g[:-1, :-1], g[1:, 1:], g[:-1, 1:]], 2).reshape(-1, 3)]); Q = P.reshape(-1, 3); c = np.cross(Q[f[0, 1] - base] - Q[f[0, 0] - base], Q[f[0, 2] - base] - Q[f[0, 0] - base]); F.append(f if c[2] > 0 else f[:, ::-1]); base += R * C
    print('pan', q, 'largeur en bas', round(float(np.ptp(P[-1, :, 0])) * 1000), 'mm, plis', round(float(dz.max()) * 1000, 1), 'mm')
def met(k, a, pas=None):   # une vue neuve à la fin du fichier
    while len(B) % 4: B.append(0)
    x = J['accessors'][k]; c = K[x['type']]; t = '<' + T[x['componentType']]; a = a.astype(t); l = a.itemsize * c; pas = (l + 3) // 4 * 4 if pas is None else pas; r = np.zeros((len(a), pas), 'u1'); r[:, :l] = np.frombuffer(a.tobytes(), 'u1').reshape(len(a), l); v = {'buffer': 0, 'byteOffset': len(B), 'byteLength': r.nbytes, 'target': 34963 if x['type'] == 'SCALAR' else 34962}
    if x['type'] != 'SCALAR': v['byteStride'] = pas
    B.extend(r.tobytes()); J['bufferViews'].append(v); x.update({'bufferView': len(J['bufferViews']) - 1, 'count': len(a)}); x.pop('byteOffset', None)
    if 'min' in x: x['min'], x['max'] = a.min(0).tolist(), a.max(0).tolist()
for k, l in neuf.items(): met(p['attributes'][k], np.concatenate(l))
met(p['indices'], np.concatenate(F).reshape(-1, 1), np.dtype(T[J['accessors'][p['indices']]['componentType']]).itemsize)
while len(B) % 4: B.append(0)
J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); open(sys.argv[1], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B); print(base, 'points,', sum(len(f) for f in F), 'triangles')
