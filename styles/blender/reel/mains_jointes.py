# mains_jointes.py <meres.json> : Odette attendait les mains croisées contre la poitrine, doigts écartés ; ils passaient les uns dans les autres. Elle les tient maintenant jointes devant la ceinture, la droite sur la gauche (chez Jeanne, c'est la gauche qui couvre la droite).
# Le geste filmé ne change pas, sauf les deux bras. Le fichier est corrigé sur place ; le repasser redonne la même chose.
import sys, json, base64, numpy as np
D = json.load(open(sys.argv[1])); PA = D['pa']; ID = {n: i for i, n in enumerate(D['os'])}; un = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def mat(q): x, y, z, w = np.moveaxis(un(q), -1, 0); return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(q.shape[:-1] + (3, 3))
def quat(M):   # une matrice rend son quaternion, w positif
    K = np.array([[M[0, 0] - M[1, 1] - M[2, 2], 0, 0, 0], [M[0, 1] + M[1, 0], M[1, 1] - M[0, 0] - M[2, 2], 0, 0], [M[0, 2] + M[2, 0], M[1, 2] + M[2, 1], M[2, 2] - M[0, 0] - M[1, 1], 0], [M[2, 1] - M[1, 2], M[0, 2] - M[2, 0], M[1, 0] - M[0, 1], np.trace(M)]]) / 3; w, v = np.linalg.eigh(K); q = v[:, -1]; return q if q[3] >= 0 else -q
def rot(a, t): a = un(np.asarray(a, float)); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def entre(a, b): a, b = un(a), un(b); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-9 else rot(c / s, np.arctan2(s, a @ b))
def joint(h, nom, gestes):
    c = h['clips'][nom]; n, N = c['n'], len(PA); J = np.array(h['j']); q = np.frombuffer(base64.b64decode(c['q']), '<i2').reshape(n, N, 4) / 32767.; T = np.array(c['t']).reshape(n, 3); L = mat(q); R = L.copy()
    for j in range(1, N): R[:, j] = R[:, PA[j]] @ L[:, j]
    def fk(): P = np.zeros((n, N, 3)); P[:, 0] = T; [P.__setitem__((slice(None), j), P[:, PA[j]] + (R[:, PA[j]] @ (J[j] - J[PA[j]]))) for j in range(1, N)]; return P
    o = fk()[:, 0] * [1, 0, 1]; s = np.sin(np.arange(n) / n * 4 * np.pi) * .004   # le souffle
    for cote, (cible, pole, doigts, paume, plis) in gestes.items():
        a, b, m = (ID[k + cote] for k in ('arm', 'for', 'hand')); P = fk(); l1, l2 = np.linalg.norm(J[b] - J[a]), np.linalg.norm(J[m] - J[b]); g = h['main'][cote]; d0 = un(J[m + 1] - J[m]); n0 = un(np.cross(g[:3], d0)); d = un(np.array(doigts, float)); p = np.array(paume, float); p = un(p - d * (p @ d)); H = np.stack([d, p, np.cross(d, p)], 1) @ np.stack([d0, n0, np.cross(d0, n0)], 1).T; u = min(1, .12 + plis[0] / 1.25)
        for f in range(n):
            t = o[f] + cible + [0, s[f], 0] - P[f, a]; e = min(np.linalg.norm(t), (l1 + l2) * .985); t = un(t); po = np.array(pole, float); po = un(po - t * (po @ t)); ca = (l1 * l1 + e * e - l2 * l2) / (2 * l1 * e); C = P[f, a] + t * l1 * ca + po * l1 * np.sqrt(max(0, 1 - ca * ca)); W = P[f, a] + t * e
            R[f, a] = entre(P[f, b] - P[f, a], C - P[f, a]) @ R[f, a]; R[f, b] = entre(P[f, m] - P[f, b], W - C) @ R[f, b]; R[f, m] = H; R[f, m + 1] = H @ rot(g[:3], plis[0]); R[f, m + 2] = R[f, m + 1] @ rot(g[:3], plis[1]); k = ID['pou' + cote]; R[f, k] = H @ rot(g[3:6], g[6] * u); R[f, k + 1] = R[f, k] @ rot(g[7:10], g[10] * u)
    for cote in gestes:
        for j in [ID[k + cote] for k in ('arm', 'for', 'hand', 'fing', 'tip', 'pou', 'pob')]:
            for f in range(n): q[f, j] = quat(R[f, PA[j]].T @ R[f, j])
            for f in range(1, n): q[f, j] *= 1 if q[f, j] @ q[f - 1, j] >= 0 else -1
    c['q'] = base64.b64encode(np.round(q * 32767).astype('<i2').tobytes()).decode()
od = [h for h in D['h'] if h['nom'] == 'Odette'][0]
joint(od, 'attendre', {'L': (np.array([.058, 1.012, .240]), (.9, -.5, -.35), (-.90, -.28, .18), (-.15, .10, -1), (.55, .60)), 'R': (np.array([-.056, 1.036, .260]), (-.9, -.5, -.35), (.88, -.32, .22), (.15, .10, -1), (.50, .55))})
json.dump(D, open(sys.argv[1], 'w'), separators=(',', ':'), ensure_ascii=False)
