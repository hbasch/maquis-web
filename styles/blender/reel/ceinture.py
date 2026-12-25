# ceinture.py <meres.glb> : la ceinture du tablier était un cerceau. Posée à la largeur des hanches, elle restait à trois ou quatre centimètres du chemisier, surtout dans le dos.
# Elle est serrée à quatre millimètres de ce qu'elle couvre ; le pan, la bavette, les brides et le nœud la suivent, de moins en moins à mesure qu'on s'en éloigne. Puis elle serre pour de bon : tout ce qui est noué à la taille rentre d'un centimètre et demi, et le chemisier blouse au-dessus.
# Les boutons du chemisier, à moitié avalés par la patte de boutonnage, reposent dessus.
# Le fichier est corrigé sur place, une seule fois (il s'en souvient). À passer après poids.py.
import sys, json, struct, numpy as np
b = bytearray(open(sys.argv[1], 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = 20 + n + 8
if J['asset'].get('extras', {}).get('ceinture'): sys.exit('ceintures déjà serrées')
T = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
place = {q['mesh']: (np.array(q.get('scale', [1, 1, 1])), np.array(q.get('translation', [0, 0, 0]))) for q in J['nodes'] if 'mesh' in q}; noms = {m['name']: i for i, m in enumerate(J['meshes'])}; lis = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def vue(k): a = J['accessors'][k]; v = J['bufferViews'][a['bufferView']]; t = np.dtype('<' + T[a['componentType']]); c = K[a['type']]; return np.ndarray((a['count'], c), t, b, B + v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride') or t.itemsize * c, t.itemsize)), a.get('normalized')
def lit(m): p = J['meshes'][noms[m]]['primitives'][0]; P, q = vue(p['attributes']['POSITION']); s, t = place[noms[m]]; return P.astype(float) / (32767. if q else 1) * s + t, vue(p['indices'])[0].reshape(-1, 3).astype(int)
for n, haut in (('Jeanne', None), ('Odette', None)):
    V, F = lit(n + '_tablier'); _, g = np.unique(V.round(5), axis=0, return_inverse=True); g = g.ravel(); pa = np.arange(g.max() + 1)
    def tete(a):
        while pa[a] != a: pa[a] = pa[pa[a]]; a = pa[a]
        return a
    for t in g[F]:
        for u in t[1:]: pa[tete(u)] = tete(t[0])
    M = np.array([tete(k) for k in g]); tour = [c for c in np.unique(M) if np.ptp(V[M == c][:, 1]) < .045 and np.ptp(V[M == c][:, 0]) > .25]; r = np.isin(M, tour); yt = V[r][:, 1].mean(); cz = V[r][:, 2].min() / 2 + V[r][:, 2].max() / 2; print(n, len(np.unique(M)), 'morceaux ; ceinture :', int(r.sum()), 'points à', round(float(yt), 3), 'm')
    tr = np.concatenate([(lambda X, I: X[I])(*lit(n + k)) for k in ('_haut', '_jupe')]); tr = tr[(np.abs(tr[:, :, 0]).max(1) < .215) & (np.abs(tr[:, :, 1].mean(1) - yt) < .4)]
    def corps(p):   # le rayon du vêtement couvert, dans la direction de p, à sa hauteur
        d = np.array([p[0], p[2] - cz]); R = np.hypot(*d); d = d / R; k = (tr[:, :, 1].min(1) <= p[1]) & (tr[:, :, 1].max(1) >= p[1]); best = 0
        for t in tr[k]:
            c = []
            for a, q in ((0, 1), (1, 2), (2, 0)):
                A, Q = t[a], t[q]
                if (A[1] - p[1]) * (Q[1] - p[1]) <= 0 and A[1] != Q[1]: s = (p[1] - A[1]) / (Q[1] - A[1]); c.append((A + s * (Q - A))[[0, 2]] - [0, cz])
            if len(c) < 2: continue
            for i in range(len(c) - 1):
                A, Q = c[i], c[i + 1]; e = Q - A; D = d[0] * e[1] - d[1] * e[0]
                if abs(D) < 1e-12: continue
                s = (A[0] * e[1] - A[1] * e[0]) / D; u = (A[0] * d[1] - A[1] * d[0]) / D
                if s > 0 and -.02 <= u <= 1.02: best = max(best, s)
        return best, R, d
    an = np.linspace(-np.pi, np.pi, 73)[:-1]; ec = []   # de combien serrer, tout autour
    for a in an:
        c = V[r]; k = np.abs(np.angle(np.exp(1j * (np.arctan2(c[:, 0], c[:, 2] - cz) - a)))) < .10; R = np.hypot(c[k][:, 0], c[k][:, 2] - cz).min(); m = max(corps(np.array([np.sin(a) * R, yt + h, cz + np.cos(a) * R]))[0] for h in (-.018, -.008, 0, .008, .018)); ec.append(max(0, R - m - .004) if m else np.nan)
    ec = np.array(ec); k = np.isfinite(ec); ec = np.interp(an, an[k], ec[k], period=2 * np.pi)
    for _ in range(3): ec = np.minimum(ec, (np.roll(ec, 1) + 2 * ec + np.roll(ec, -1)) / 4)
    print('   à serrer de (mm), derrière, côté, devant :', [round(1000 * float(np.interp(a, an, ec, period=2 * np.pi)), 1) for a in (-np.pi, np.pi / 2, 0)])
    N = V.copy(); sb = {c: (np.ptp(V[M == c][:, 1]) < .16 and V[M == c][:, 2].max() < cz) for c in np.unique(M)}   # le nœud et ses boucles se déplacent d'un bloc
    for i, p in enumerate(V):
        w = 1. if sb[M[i]] or r[i] else float(lis(yt - .15, yt - .012, p[1]) if p[1] < yt else 1 - lis(yt + .012, yt + .16, p[1]))
        if w <= 0: continue
        a = np.pi if sb[M[i]] else np.arctan2(p[0], p[2] - cz); s = w * float(np.interp(a, an, ec, period=2 * np.pi))
        if sb[M[i]]: N[i, 2] += s; continue
        m, R, d = corps(p); s = min(s, max(0, R - m - .003)) if m else s; N[i, [0, 2]] = d * (R - s) + [0, cz]
    s, t = place[noms[n + '_tablier']]; P, q = vue(att := J['meshes'][noms[n + '_tablier']]['primitives'][0]['attributes']['POSITION']); P[:] = np.round((N - t) / s * (32767. if q else 1)) if q else (N - t) / s; print('   déplacés :', int((np.abs(N - V).max(1) > 5e-4).sum()), 'points, au plus', round(1000 * float(np.linalg.norm(N - V, axis=1).max()), 1), 'mm')
    for m in ('_haut', '_jupe', '_tablier', '_peau'):   # la taille serrée
        if n + m not in noms: continue
        X, _ = lit(n + m); k = np.abs(X[:, 0]) < .215; w = k * np.exp(-((X[:, 1] - yt) / .036) ** 2) - k * .35 * np.exp(-((X[:, 1] - yt - .085) / .035) ** 2) * (m in ('_haut', '_tablier')); R = np.hypot(X[:, 0], X[:, 2] - cz); q = 1 - .015 * w / np.maximum(R, .03); X[:, 0] *= q; X[:, 2] = cz + (X[:, 2] - cz) * q
        s, t = place[noms[n + m]]; P, q = vue(J['meshes'][noms[n + m]]['primitives'][0]['attributes']['POSITION']); P[:] = np.clip(np.round((X - t) / s * 32767.), -32767, 32767) if q else (X - t) / s
    X, _ = lit(n + '_tablier'); tr = np.concatenate([(lambda X, I: X[I])(*lit(n + k)) for k in ('_haut', '_jupe')]); tr = tr[(np.abs(tr[:, :, 0]).max(1) < .215) & (np.abs(tr[:, :, 1].mean(1) - yt) < .4)]; pris = 0   # la bavette reste devant ce qu'elle couvre : le tricot ressortait au travers
    for i, p in enumerate(X):
        if sb[M[i]] or r[i] or not yt + .012 < p[1] < yt + .24 or p[2] < cz: continue
        m = max(corps(p + [dx, dy, 0])[0] for dx, dy in ((0, 0), (0, .014), (0, -.014), (.012, 0), (-.012, 0))); _, R, d = corps(p); e = m + .0080 - R
        if e > 0: X[i, [0, 2]] = d * (R + e) + [0, cz]; pris += 1
    s, t = place[noms[n + '_tablier']]; P, q = vue(J['meshes'][noms[n + '_tablier']]['primitives'][0]['attributes']['POSITION']); P[:] = np.clip(np.round((X - t) / s * 32767.), -32767, 32767) if q else (X - t) / s; print('   bavette remise devant :', pris, 'points')
    B_ = lit(n + '_tablier')[0][r]; ab = np.arctan2(B_[:, 0], B_[:, 2] - cz); rb = np.hypot(B_[:, 0], B_[:, 2] - cz); dedans = np.array([rb[np.abs(np.angle(np.exp(1j * (ab - a)))) < .10].min() for a in an])
    for m, e in (('_haut', .0050), ('_jupe', .0055), ('_tablier', .0028)):   # rien ne dépasse sous la ceinture ; le chemisier est rentré dans la jupe : son bas s'arrête derrière la ceinture
        X, _ = lit(n + m); pris = 0
        if n + m == 'Odette_haut': k = (np.abs(X[:, 0]) < .215) & (X[:, 1] < yt - .008); X[k, 1] = yt - .008
        for i, p in enumerate(X):
            if m == '_tablier' and (sb[M[i]] or r[i]) or abs(p[0]) > .215 or not yt - .13 < p[1] < yt + .02: continue
            q_ = np.array([p[0], p[2] - cz]); R = np.hypot(*q_); L = R
            if p[1] > yt - .022: L = min(L, float(np.interp(np.arctan2(*q_), an, dedans, period=2 * np.pi)) - e)
            if L < R - 1e-5: X[i, [0, 2]] = q_ / R * L + [0, cz]; pris += 1
        s, t = place[noms[n + m]]; P, q = vue(J['meshes'][noms[n + m]]['primitives'][0]['attributes']['POSITION']); P[:] = np.clip(np.round((X - t) / s * 32767.), -32767, 32767) if q else (X - t) / s; print('   rentrés sous la ceinture,', m[1:], ':', pris)
    X, I = lit(n + '_tablier'); tr = X[I]; tr = tr[(np.abs(tr[:, :, 0]).max(1) < .24) & (tr[:, :, 1].max(1) > yt - .22) & (tr[:, :, 1].min(1) < yt) & ~r[I].any(1) & ~np.array([sb[c] for c in M])[I].any(1)]
    for m in ('_haut', '_jupe'):   # sous le pan, la jupe et le bas du tricot restent en retrait : ils ressortaient en dents sous la ceinture
        X, _ = lit(n + m); pris = 0
        for i, p in enumerate(X):
            if abs(p[0]) > .215 or not yt - .18 < p[1] < yt + .004: continue
            _, R, d = corps(p); c = [q for q in (corps(p + [d[1] * a, dy, -d[0] * a])[0] for a, dy in ((0, 0), (.013, 0), (-.013, 0), (0, .013), (0, -.013), (.011, -.011), (-.011, -.011))) if q]   # au creux d'un pli du pan, pas à sa crête
            if not c: continue
            e = (R - (min(c) - .006)) * float(lis(yt - .18, yt - .10, p[1]))
            if e > 0: X[i, [0, 2]] = d * (R - e) + [0, cz]; pris += 1
        s, t = place[noms[n + m]]; P, q = vue(J['meshes'][noms[n + m]]['primitives'][0]['attributes']['POSITION']); P[:] = np.clip(np.round((X - t) / s * 32767.), -32767, 32767) if q else (X - t) / s; print('   en retrait sous le pan,', m[1:], ':', pris)
def poids(m): a = [vue(J['meshes'][noms[m]]['primitives'][0]['attributes'][k])[0] for k in ('_SI', '_SW')]; w = np.zeros((len(a[0]), 29)); [np.add.at(w, (np.arange(len(w)), a[0][:, k]), a[1][:, k] / 255.) for k in range(4)]; return a, w / w.sum(1, keepdims=True)
for n in ('Jeanne', 'Odette'):   # à la taille, tout plie ensemble : la bavette, les brides et la ceinture comme ce qu'elles couvrent, et ce qui passe sous la ceinture comme la jupe. Penchée, le tricot passait au travers
    yt = {'Jeanne': .953, 'Odette': .986}[n]; Q = {m: (*lit(n + m), *poids(n + m)) for m in ('_haut', '_jupe', '_tablier')}; neuf = {}
    def pres(X, m):   # les poids de la pièce m, là où X la touche
        Y, _, _, w = Q[m]; k = np.abs(Y[:, 0]) < (.2 if m == '_haut' else 9); Y, w = Y[k], w[k]; r = np.zeros((len(X), 29))
        for a in range(0, len(X), 800): d = ((X[a:a + 800, None] - Y[None]) ** 2).sum(2); i = np.argpartition(d, 10, 1)[:, :10]; e = 1 / (np.take_along_axis(d, i, 1) + 4e-5); r[a:a + 800] = (w[i] * e[:, :, None]).sum(1) / e.sum(1)[:, None]
        return r
    def fond(X, F, k, v):   # adoucis le long de la pièce
        E = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]; E = np.r_[E, E[:, ::-1]]; E = E[k[E].all(1)]
        for _ in range(4): t = np.zeros_like(v); c = np.zeros(len(v)); np.add.at(t, E[:, 0], v[E[:, 1]]); np.add.at(c, E[:, 0], 1); v = np.where(c[:, None] > 0, .5 * v + .5 * t / np.maximum(c, 1)[:, None], v)
        return v
    # au-dessus de la ceinture, le tablier plie comme le tricot ; ce qui passe sous le pan, la jupe et le bas du tricot, plie comme le tablier
    X, F, a, w = Q['_tablier']; k = X[:, 1] > yt - .08; v = np.zeros_like(w); v[k] = pres(X[k], '_haut'); f = lis(yt - .06, yt - .005, X[:, 1])[:, None]; w = np.where(k[:, None], f * fond(X, F, k, v) + (1 - f) * w, w); neuf['_tablier'] = k, w; Q['_tablier'] = X, F, a, w; Tb = X
    for m in ('_jupe', '_haut'):
        X, F, a, w = Q[m]; k = (np.abs(X[:, 0]) < .23) & (X[:, 1] > yt - .34) & (X[:, 1] < yt + (.2 if m == '_jupe' else 0)); v = np.zeros_like(w); v[k] = pres(X[k], '_tablier'); d = np.full(len(X), 9.); d[k] = [np.sqrt(((Tb - p) ** 2).sum(1).min()) for p in X[k]]
        c = (1 - lis(.020, .060, d)) * lis(yt - .34, yt - .20, X[:, 1]) * (1 if m == '_jupe' else 1 - lis(yt - .02, yt, X[:, 1])); c = c[:, None]; neuf[m] = k, np.where(k[:, None], c * fond(X, F, k, v) + (1 - c) * w, w)
    for m, (k, v) in neuf.items():
        si, sw = Q[m][2]; i = np.argsort(-v, 1)[:, :4]; v = np.take_along_axis(v, i, 1); v = np.round(v / np.maximum(v.sum(1, keepdims=True), 1e-9) * 255); v[:, 0] += 255 - v.sum(1); si[k] = i[k]; sw[k] = v[k]; print('  ', n + m, ':', int(k.sum()), 'points plient avec la taille')
X, F = lit('Odette_metal'); _, g = np.unique(X.round(5), axis=0, return_inverse=True); g = g.ravel(); pa = np.arange(g.max() + 1)
for t in g[F]:
    for u in t[1:]: pa[tete(u)] = tete(t[0])
M = np.array([tete(k) for k in g]); tr = (lambda X, I: X[I])(*lit('Odette_haut')); tr = tr[(np.abs(tr[:, :, 0]).max(1) < .16) & (tr[:, :, 2].mean(1) > .02)]
def devant(x, y):   # le chemisier vu de face
    A, u, v = tr[:, 0], tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]; D = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]; D = np.where(np.abs(D) < 1e-12, 1e9, D); a, b_ = x - A[:, 0], y - A[:, 1]; s, t = (a * v[:, 1] - b_ * v[:, 0]) / D, (u[:, 0] * b_ - u[:, 1] * a) / D; k = (s >= 0) & (t >= 0) & (s + t <= 1); return (A[:, 2] + s * u[:, 2] + t * v[:, 2])[k].max() if k.any() else -9
H = lit('Odette_haut')[0]; os_ = lambda m: [vue(J['meshes'][noms[m]]['primitives'][0]['attributes'][k])[0] for k in ('_SI', '_SW')]
for c in np.unique(M):
    k = M == c; m = X[k].mean(0)
    if abs(m[0]) > .04 or not .95 < m[1] < 1.46: continue
    q_ = np.abs(X[k][:, :2] - m[:2]).max(); z = max(devant(m[0] + q_ * x, m[1] + q_ * y) for x, y in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, .7), (.7, -.7), (-.7, -.7))); e = z - X[k][:, 2].min() - .0004; X[k, 2] += e; pres = int(((H - X[k].mean(0)) ** 2).sum(1).argmin())
    for a, h in zip(os_('Odette_metal'), os_('Odette_haut')): a[k] = h[pres]   # cousu : il suit le tissu
    print('   bouton à', m.round(3), 'rayon', round(1000 * float(q_), 1), 'mm, avancé de', round(1000 * float(e), 1), 'mm')
s, t = place[noms['Odette_metal']]; P, q = vue(J['meshes'][noms['Odette_metal']]['primitives'][0]['attributes']['POSITION']); P[:] = np.clip(np.round((X - t) / s * 32767.), -32767, 32767) if q else (X - t) / s
J['asset']['extras'] = {**J['asset'].get('extras', {}), 'ceinture': 1}; j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); q = b[B:]
open(sys.argv[1], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(q)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(q), 0x004E4942) + q)
