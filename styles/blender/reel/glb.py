"""Lire et remplacer une maille dans un .glb du jeu, sur place : positions sur 16 bits, normales et couleurs sur 8 bits, les octets devenus inutiles jetés."""
import json, struct, numpy as np
TYPES = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; LARGE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class Glb:
    def __init__(s, chemin): b = open(chemin, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.J = json.loads(b[20:20 + n]); s.B = bytearray(b[28 + n:28 + n + struct.unpack('<I', b[20 + n:24 + n])[0]]); s.poids = len(b)
    def noms(s): return [m['name'] for m in s.J['meshes']]
    def _m(s, nom): i = s.noms().index(nom); return s.J['meshes'][i], next(q for q in s.J['nodes'] if q.get('mesh') == i)
    def tableau(s, i):
        a = s.J['accessors'][i]; v = s.J['bufferViews'][a['bufferView']]; t = np.dtype('<' + TYPES[a['componentType']]); k = LARGE[a['type']]
        return np.ndarray((a['count'], k), t, bytes(s.B), v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * k, t.itemsize)).copy()
    def maille(s, nom):   # les tableaux tels quels, les positions en mètres, les triangles
        m, nd = s._m(nom); p = m['primitives'][0]; A = {k: s.tableau(i) for k, i in p['attributes'].items()}; a = s.J['accessors'][p['attributes']['POSITION']]
        P = A['POSITION'].astype(float) / (np.iinfo(A['POSITION'].dtype).max if a.get('normalized') else 1) * nd.get('scale', [1, 1, 1]) + nd.get('translation', [0, 0, 0]); return A, P, s.tableau(p['indices']).reshape(-1, 3).astype(int)
    def marque(s, nom): return s._m(nom)[0].get('extras', {})
    def _ajoute(s, a, cible, type_, normalise=False):
        a = np.ascontiguousarray(a); t = a.dtype.itemsize * (a.shape[1] if a.ndim > 1 else 1); large = (t + 3) // 4 * 4 if a.ndim > 1 else t; s.B.extend(b'\0' * (-len(s.B) % 4)); o = np.zeros((len(a), large), 'u1'); o[:, :t] = a.view('u1').reshape(len(a), t)
        s.J['bufferViews'].append({'buffer': 0, 'byteOffset': len(s.B), 'byteLength': large * len(a), 'target': cible, **({'byteStride': large} if a.ndim > 1 else {})}); s.B.extend(o.tobytes()); c = next(k for k, v in TYPES.items() if np.dtype(v) == a.dtype)
        s.J['accessors'].append({'bufferView': len(s.J['bufferViews']) - 1, 'componentType': c, 'count': len(a), 'type': type_, **({'normalized': True} if normalise else {}), **({'min': [int(x) for x in a.min(0)], 'max': [int(x) for x in a.max(0)]} if type_ == 'VEC3' and a.dtype.itemsize == 2 else {})}); return len(s.J['accessors']) - 1
    def remplace(s, nom, P, N, F, couleur, uv=None, extras=None):   # P en mètres, couleur entre 0 et 1, uv déjà sur 16 bits
        m, nd = s._m(nom); O = (P.min(0) + P.max(0)) / 2; S = float((P.max(0) - P.min(0)).max()) / 2 * 1.0001; nd['scale'], nd['translation'] = [S] * 3, O.tolist(); nd.pop('rotation', None); F = np.asarray(F).reshape(-1)
        a = {'POSITION': s._ajoute(np.round((P - O) / S * 32767).astype('<i2'), 34962, 'VEC3', True), 'NORMAL': s._ajoute(np.round(np.clip(N, -1, 1) * 127).astype('i1'), 34962, 'VEC3', True), 'COLOR_0': s._ajoute(np.round(np.clip(couleur, 0, 1) * 255).astype('u1'), 34962, 'VEC4', True)}
        if uv is not None: a['TEXCOORD_0'] = s._ajoute(uv.astype('<u2'), 34962, 'VEC2', True)
        m['primitives'] = [{**m['primitives'][0], 'attributes': a, 'indices': s._ajoute(F.astype('<u2' if len(P) < 65536 else '<u4'), 34963, 'SCALAR')}]
        if extras: m['extras'] = {**m.get('extras', {}), **extras}
    def sauve(s, chemin):
        J = s.J; refs = sorted({i for m in J['meshes'] for p in m['primitives'] for i in [*p['attributes'].values(), p['indices'], *[j for c in p.get('targets', []) for j in c.values()]]}); acc = [J['accessors'][i] for i in refs]   # les formes du visage (targets) aussi
        for m in J['meshes']:
            for p in m['primitives']: p['attributes'] = {k: refs.index(i) for k, i in p['attributes'].items()}; p['indices'] = refs.index(p['indices']); p.update({'targets': [{k: refs.index(i) for k, i in c.items()} for c in p['targets']]} if 'targets' in p else {})
        J['accessors'] = acc; vues = sorted({a['bufferView'] for a in acc}); neuf = bytearray(); V = []
        for i in vues: v = J['bufferViews'][i]; o = v.get('byteOffset', 0); neuf.extend(b'\0' * (-len(neuf) % 4)); V.append({**v, 'byteOffset': len(neuf)}); neuf += s.B[o:o + v['byteLength']]
        for a in acc: a['bufferView'] = vues.index(a['bufferView'])
        J['bufferViews'] = V; J['buffers'] = [{'byteLength': len(neuf) + -len(neuf) % 4}]; t = json.dumps(J, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4); neuf += b'\0' * (-len(neuf) % 4); n = 28 + len(t) + len(neuf)
        open(chemin, 'wb').write(struct.pack('<4sII', b'glTF', 2, n) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(neuf), b'BIN\0') + neuf); print(s.poids, '->', n, 'octets')
def bruit(P, g=0):   # un bruit lisse à trois dimensions, entre 0 et 1
    i = np.floor(P); t = P - i; t = t * t * (3 - 2 * t); r = 0
    for x in (0, 1):
        for y in (0, 1):
            for z in (0, 1): v = np.sin((i[..., 0] + x) * 127.1 + (i[..., 1] + y) * 311.7 + (i[..., 2] + z) * 74.7 + g * 19.19) * 43758.5453; r = r + (v - np.floor(v)) * np.abs(1 - x - t[..., 0]) * np.abs(1 - y - t[..., 1]) * np.abs(1 - z - t[..., 2])
    return r
def mailler(D, X):   # la surface D = 0 d'une grille : un point par case traversée, deux triangles par arête coupée ; X : les trois axes
    s = D < 0; N = tuple(v - 1 for v in D.shape); acc = np.zeros(N + (3,)); cnt = np.zeros(N)
    for ax in range(3):
        r = [q for q in range(3) if q != ax]
        for u in (0, 1):
            for v in (0, 1):
                e = [0, 0, 0]; e[r[0]], e[r[1]] = u, v; f = list(e); f[ax] = 1; i0, i1 = (tuple(slice(w[q], w[q] + N[q]) for q in range(3)) for w in (e, f)); c = s[i0] != s[i1]; t = np.where(c, D[i0] / np.where(c, D[i0] - D[i1], 1), 0); q = np.stack([np.full(N, float(w)) for w in e], -1); q[..., ax] = t; acc += np.where(c[..., None], q, 0); cnt += c
    m = cnt > 0; num = -np.ones(N, int); num[m] = np.arange(m.sum()); V = (np.argwhere(m) + acc[m] / cnt[m][:, None]) * [a[1] - a[0] for a in X] + [a[0] for a in X]; Q = []
    for ax in range(3):
        r = [q for q in range(3) if q != ax]; c = np.argwhere(np.take(s, range(D.shape[ax] - 1), ax) != np.take(s, range(1, D.shape[ax]), ax)); c = c[(c[:, r[0]] > 0) & (c[:, r[1]] > 0) & (c[:, r[0]] < N[r[0]]) & (c[:, r[1]] < N[r[1]])]
        k = [c.copy() for _ in range(4)]; k[1][:, r[0]] -= 1; k[2][:, r[0]] -= 1; k[2][:, r[1]] -= 1; k[3][:, r[1]] -= 1; q = np.stack([num[tuple(w.T)] for w in k], 1); sens = s[tuple(c.T)] ^ (ax == 1); q[~sens] = q[~sens][:, ::-1]; Q.append(q)
    return V, np.concatenate(Q)
def alleger(V, Q, cible):   # la même forme avec environ « cible » triangles
    import bpy
    me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], Q.tolist()); me.update(); ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, cible / (2 * len(Q))); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q = e.to_mesh(); q.calc_loop_triangles()
    r = np.array([v.co[:] for v in q.vertices]), np.array([t.vertices[:] for t in q.loop_triangles]); e.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return r
