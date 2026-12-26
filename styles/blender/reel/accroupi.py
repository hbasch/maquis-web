# accroupi.py <hommes_jeu.glb> <accroupi.bin> : le bas de la veste du joueur quand il se penche, s'accroupit ou met un genou en terre.
# Les os seuls en faisaient une cloche raide : elle gonflait dans le dos, et ses coins partaient en cornes sur les cuisses (relevé par un œil neuf sur les photos du robot, à côté des hommes accroupis de la photo des Carteaux).
# Dans trois poses relevées dans le jeu (data/poses_accroupi.json : « pose », cuisses à 65 degrés ; « prend », à 107 ; « genou »), le bas de la veste est lâché et retombe au calcul : le tissu ne s'allonge pas, il pèse, il s'arrête sur le pantalon.
# L'écart avec la forme que donnent les os est ramené dans la pose de repos et rangé à part ; src/reel/tombe.js l'ajoute selon la levée de chaque cuisse. La maille de hommes_jeu.glb n'est pas touchée : on relance ce calcul autant qu'on veut, et il le faut après tout changement de la veste.
# Seul le joueur en a besoin : le bord de côtes d'un pull tient à la taille (essayé sur Émile, il s'y froissait).
# Format : « ACC1 », le nombre de vêtements ; pour chacun son nom sur 16 octets, le nombre de points de sa maille, le nombre n de points qui bougent ; puis rang u32[n], écarts i16[3 poses][3n] (en 1/50000 m), normales i8[3 poses][3n] (écart, 1/63), complété à 4 octets.
import sys, os, json, struct, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import voir_habit as V; from glb import Glb; from scipy.spatial import cKDTree; from scipy.sparse import csr_matrix; from scipy.sparse.csgraph import dijkstra
ICI = os.path.dirname(os.path.abspath(__file__)); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
J = json.load(open(ICI + '/../data/poses_accroupi.json')); CORPS = json.load(open(ICI + '/../../assets/reel/hommes_jeu.json')); PA = CORPS['pa']; mat = lambda p: np.array(J[p]).reshape(-1, 4, 4).transpose(0, 2, 1)
def bord(P, cu):   # le devant que peau.js pousse déjà devant la cuisse levée (BORD)
    c = cu[1] + (cu[0] - cu[1]) * ss(-.06, .06, P[:, 0]); d = nrm(np.c_[P[:, 0], np.zeros(len(P)), P[:, 2] * 1.3] + 1e-5); return P + d * (.034 * c * (1 - ss(.98, 1.14, P[:, 1])) * ss(-.12, 0, P[:, 2]) * (np.abs(P[:, 0]) <= .27))[:, None]
def normales(X, F): fn = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); vn = np.zeros_like(X); [np.add.at(vn, F[:, j], fn) for j in range(3)]; return nrm(vn)
class Veste:
    def __init__(s, G, nom):
        s.nom = nom; s.j = np.array(next(h['j'] for h in CORPS['h'] if h['nom'] == nom)); s.A, s.P, s.T = G.maille(nom + '_haut'); s.Ab, s.Pb, s.Tb = G.maille(nom + '_bas'); u, inv = np.unique(np.round(s.P * 5000).astype(int), axis=0, return_inverse=True); s.inv = inv.ravel(); s.n = len(u); s.nb = np.bincount(s.inv); s.Q = s.soude(s.P)
        F = s.inv[s.T]; s.F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; W = s.A['_SW'].astype(float); s.W = W / W.sum(1, keepdims=True); s.I = s.A['_SI'].astype(int); s.bras = np.bincount(s.inv, sum((s.W * (s.I == b)).sum(1) for b in range(5, 17))) / s.nb
        F = s.F; E = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); E, ie = np.unique(E, axis=0, return_inverse=True); ie = ie.ravel(); op = np.concatenate([F[:, 2], F[:, 0], F[:, 1]]); o = np.argsort(ie, kind='stable'); q = ie[o]; k = np.where(q[1:] == q[:-1])[0]; C = np.c_[op[o][k], op[o][k + 1]]; s.E, s.C = E, C[C[:, 0] != C[:, 1]]
        r = np.linalg.norm(s.Q[E[:, 0]] - s.Q[E[:, 1]], axis=1); s.graphe = csr_matrix((np.r_[r, r], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(s.n, s.n))
    def soude(s, X): return np.stack([np.bincount(s.inv, X[:, k]) for k in range(3)], 1) / s.nb[:, None]
    def melange(s, M): B = np.zeros((len(s.P), 3, 3)); [np.add(B, s.W[:, k][:, None, None] * M[s.I[:, k]][:, :3, :3], out=B) for k in range(s.W.shape[1])]; return B
    def lache(s, pose, cu, dos=(1.15, 1.28), devant=(1.06, 1.18), pas=70, repos=70, marge=.011, poids=.0006, fin=3):
        """L'homme passe de la position debout à cette pose, et le bas de la veste, lâché, suit pas à pas : la cuisse qui monte soulève le devant, le dos retombe sur les reins.
        dos, devant : les hauteurs (au repos) où le tissu est libre et où il est tenu. Rend la pose, la forme des os et l'écart."""
        y, z = s.Q[:, 1], s.Q[:, 2]; dv = ss(-.04, .11, z); h0, h1 = dos[0] + (devant[0] - dos[0]) * dv, dos[1] + (devant[1] - dos[1]) * dv; lib = (1 - ss(0, 1, (y - h0) / (h1 - h0))) * (1 - ss(.08, .35, s.bras)) * (np.abs(s.Q[:, 0]) < .30)
        anc = np.where((lib < .02) & (y > 1.) & (s.bras < .2))[0]; loin, _, src = dijkstra(s.graphe, indices=anc, min_only=True, return_predecessors=True)   # un point ne s'éloigne jamais de l'ancrage le plus proche de plus que la longueur du tissu entre eux
        act = lambda E: E[(lib[E] > .01).any(1)]; E, C = act(s.E), act(s.C); lg = lambda E: np.linalg.norm(s.Q[E[:, 0]] - s.Q[E[:, 1]], axis=1); r, rc = lg(E), lg(C); L = np.where(lib > .01)[0]; dg, dc = np.bincount(E.ravel(), minlength=s.n).clip(1), np.bincount(C.ravel(), minlength=s.n).clip(1); peau = lambda M, u: s.soude(V.peau(s.A, M, bord(s.P, np.array(cu) * u))[0]); va = s.trajet(pose)
        X = peau(va(0), 0); av = X.copy()
        def tient(E, r, ks, kc, dg): d = X[E[:, 1]] - X[E[:, 0]]; l = np.linalg.norm(d, axis=1); e = l - r; wa, wb = lib[E[:, 0]], lib[E[:, 1]]; g = (d / (l[:, None] + 1e-9)) * (np.where(e > 0, ks, kc) * e / (wa + wb + 1e-6))[:, None]; q = np.zeros_like(X); np.add.at(q, E[:, 0], g * wa[:, None]); np.add.at(q, E[:, 1], -g * wb[:, None]); X[:] = X + q / dg[:, None] * 2.2
        for it in range(1, pas + repos + 1):
            if it <= pas: M = va(ss(0, 1, it / pas)); os_ = peau(M, ss(0, 1, it / pas)); Y, NY = V.peau(s.Ab, M, s.Pb); ty = cKDTree(Y)
            v = np.clip(X - av, -.02, .02) * (.92 if it < pas + repos * .5 else .8); av = X.copy(); X += v * lib[:, None]; X[:, 1] -= poids * lib; X += (os_ - X) * ((1 - lib) ** 2)[:, None]
            for _ in range(8): tient(E, r, 1., .5, dg); tient(C, rc, .4, .16, dc)
            X[lib <= .01] = os_[lib <= .01]; a = X[src[L]]; w = X[L] - a; l = np.linalg.norm(w, axis=1); X[L] = a + w * np.minimum(1, loin[L] * 1.01 / np.maximum(l, 1e-9))[:, None]
            x = X[L]; d, i = ty.query(x, k=4); p = ((x[:, None] - Y[i]) * NY[i]).sum(2); pm = np.average(p, axis=1, weights=1 / (d + 1e-3)); e = np.clip(marge - pm, 0, .03) * (d[:, 0] < .10); X[L] = x + nrm(NY[i].mean(1)) * (e * lib[L])[:, None]; av[L] += (X[L] - av[L]) * np.where(e > 0, .5, 0)[:, None]   # posé sur la toile du pantalon, il accroche
        X0 = V.peau(s.A, M, bord(s.P, cu))[0]; D = X - s.soude(X0)
        for _ in range(fin): q = np.zeros_like(D); np.add.at(q, E[:, 0], D[E[:, 1]]); np.add.at(q, E[:, 1], D[E[:, 0]]); D[L] = D[L] * .5 + .5 * (q / dg[:, None])[L]
        return M, X0, (D * (lib > .01)[:, None])[s.inv], (Y, NY)
    def trajet(s, pose):   # de debout à la pose : chaque os tourne par le plus court chemin
        from scipy.spatial.transform import Rotation as R; A, B = mat('debout'), mat(pose); j = s.j; tour = lambda M: [M[b][:3, :3] if p < 0 else M[p][:3, :3].T @ M[b][:3, :3] for b, p in enumerate(PA)]; a, b = tour(A), tour(B); log = [R.from_matrix(x.T @ y).as_rotvec() for x, y in zip(a, b)]; t = [M[0][:3, :3] @ j[0] + M[0][:3, 3] for M in (A, B)]
        def va(u):
            W, P, M = [], [], np.zeros((29, 4, 4))
            for b, p in enumerate(PA): q = a[b] @ R.from_rotvec(log[b] * u).as_matrix(); W.append(q if p < 0 else W[p] @ q); P.append(t[0] + (t[1] - t[0]) * u if p < 0 else P[p] + W[p] @ (j[b] - j[p])); M[b][:3, :3] = W[b]; M[b][:3, 3] = P[b] - W[b] @ j[b]; M[b][3, 3] = 1
            return M
        return va
    def repos(s, M, X0, D):   # l'écart et la normale, ramenés dans la pose de repos
        B = s.melange(M); inv = np.linalg.inv(B); d = np.einsum('nij,nj->ni', inv, D); nb = lambda X: nrm(np.einsum('nij,nj->ni', inv, normales(s.soude(X), s.F)[s.inv])); return d, nb(X0 + D) - nb(X0)
POSES = (('pose', (.95, .8), dict(fin=5)), ('prend', (1, 1), dict(devant=(.86, .95), dos=(1.12, 1.26), fin=5)), ('genou', (1, 0), dict(fin=5)))   # la pose, la levée des cuisses que lit peau.js (BORD) ; accroupi, le devant reste sur les cuisses : libre, il pendait entre les jambes comme un tablier
if __name__ == '__main__':
    G = Glb(sys.argv[1]); H = []; t0 = time.time()
    for nom in ('Weygand',):
        s = Veste(G, nom); R = []
        for pose, cu, k in POSES: M, X0, D, _ = s.lache(pose, cu, **k); R.append(s.repos(M, X0, D)); l = np.linalg.norm(D, axis=1); print(nom, pose, 'écart médian', round(float(np.median(l[l > .001])) * 100, 1), 'cm, au plus', round(float(l.max()) * 100, 1), 'cm', round(time.time() - t0, 1), 's', flush=True)
        k = np.where(np.max([np.linalg.norm(d, axis=1) for d, _ in R], axis=0) > .0004)[0]; b = nom.encode().ljust(16, b'\0') + struct.pack('<II', len(s.P), len(k)) + k.astype('<u4').tobytes() + b''.join(np.clip(np.round(d[k] * 5e4), -32767, 32767).astype('<i2').tobytes() for d, _ in R) + b''.join(np.clip(np.round(n[k] * 63), -127, 127).astype('i1').tobytes() for _, n in R); H.append(b + b'\0' * (-len(b) % 4)); print(nom, len(k), 'points,', len(H[-1]) // 1024, 'Ko')
    open(sys.argv[2], 'wb').write(b'ACC1' + struct.pack('<I', len(H)) + b''.join(H))
