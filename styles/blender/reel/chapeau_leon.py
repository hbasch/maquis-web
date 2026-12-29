"""Le chapeau de Léon, d'après la photo du groupe devant la baraque (le deuxième homme) : un feutre sombre à la calotte haute, fendue et pincée devant, aux bords relevés, enfoncé sur la tête. Avant, un chapeau plat posé à l'arrière du crâne,
relevé de 36 degrés : de face, la nuit, son bord noir faisait une auréole. L'ouverture prend la forme exacte du crâne et des cheveux. Même feutre, même couleur, même ruban.
Celui de Gaspard, à sa forme, descend d'un centimètre : il était posé sur la tête, pas porté.
Usage, après coiffes.py (se relance sans dommage) : python3 blender/reel/chapeau_leon.py assets/reel/hommes_jeu.glb [essai.glb] ; puis ombre_visage.py assets/reel/hommes_jeu.glb Leon,Inconnu"""
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import *; import coiffes as co
N, C, HAUT = 'Inconnu', np.array([0, 1.706, .050]), co.unit((.060, 1, -.120))   # l'ouverture : son centre, son axe (six degrés vers l'arrière, trois sur le côté)
SEG = 36; doux = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def fenetre(x, a, b, f): return doux(a - f, a + f, x) * (1 - doux(b - f, b + f, x))
def tour(V, h, e=.007):   # le rayon du crâne et des cheveux autour de l'axe, à la hauteur h
    q = V[np.abs(V[:, 1] - h) < e]; a = np.arctan2(q[:, 0], q[:, 2]); r = np.hypot(q[:, 0], q[:, 2]); T = np.arange(SEG) / SEG * 2 * math.pi; R = np.array([r[np.abs(np.angle(np.exp(1j * (a - t)))) < .16].max(initial=0) for t in T]); m = R > 0
    if not m.any(): return np.zeros(SEG)
    R = np.where(m, R, R[m].mean()); f = np.fft.rfft(R); f[5:] = 0; return np.maximum(np.fft.irfft(f, SEG), 0)
def forme(V):
    T = np.arange(SEG) / SEG * 2 * math.pi; S, K = np.sin(T), np.cos(T); r0 = np.maximum(tour(V, 0), np.maximum(tour(V, .010), tour(V, -.006))) + .0028; d = np.stack([S, 0 * S, K], 1); y = np.array([0, 1., 0])
    large = .054 + .006 * K; leve = .013 + .024 * np.abs(S) ** 1.6 + .006 * np.maximum(-K, 0) + .004 * np.maximum(K, 0); L = lambda t, e: d * (r0 + large * t)[:, None] + y * (leve * t ** 1.9 + e)[:, None]; ep = .0030   # le bord : relevé sur les côtés, souple devant
    P = [L(0., 0.), L(.45, 0.), L(.95, 0.), L(1.0, ep / 2), L(.95, ep), L(.45, ep), d * (r0 + .0030)[:, None] + y * .0055]
    for h, k in ((.034, .985), (.062, .945), (.086, .875), (.103, .745), (.1115, .50), (.1135, .22), (.1138, .04)): P.append(d * np.maximum(r0 * k, (tour(V, h) + .003) * (h < .055))[:, None] + y * h)
    return np.stack(P)
def fend(X):   # la fente de la calotte, d'avant en arrière, et les deux pincements de devant : la main qui l'enlève et le remet
    x, y, z = X[..., 0], X[..., 1], X[..., 2]; k = doux(.060, .106, y); Y = y - .031 * k * np.exp(-(x / .021) ** 2) * fenetre(z, -.060, .058, .022) - .010 * k * doux(.02, -.08, z)
    p = np.exp(-((np.abs(x) - .046) / .020) ** 2 - ((z - .056) / .028) ** 2) * doux(.040, .082, y); return np.stack([x - np.sign(x) * .0145 * p, Y, z - .006 * p], -1)
def descend(g, n, axe, de):   # la même coiffe, plus bas ; son ombre se recalcule
    if g.marque(n + '_coiffe').get('pose'): return
    A, P, F = g.maille(n + '_coiffe'); P = P - co.unit(axe) * de; T, TF, k = [P], [F], len(P)
    for m in ('_visage', '_cheveux'): _, a, b = g.maille(n + m); T.append(a); TF.append(b + k); k += len(a)
    U = A['NORMAL'][:, :3] / 127.; K = A['COLOR_0'] / 255.; K[:, 0] = np.clip(.10 + 1.02 * co.jour(P, U, np.concatenate(T), np.concatenate(TF)), 0, 1); at = lambda: g._m(n + '_coiffe')[0]['primitives'][0]['attributes']; q = {a: i for a, i in at().items() if a in ('_SI', '_SW')}; g.remplace(n + '_coiffe', P, U, F, K, extras={'pose': 1}); at().update(q)
if __name__ == '__main__':
    g = Glb(sys.argv[1]); z = co.unit(np.array([0, 0, 1.]) - HAUT * HAUT[2]); B = np.stack([np.cross(HAUT, z), HAUT, z]); V = np.concatenate([g.maille(N + m)[1] for m in ('_visage', '_cheveux')]); V = (V - C) @ B.T; P = forme(V); print('ouverture', np.ptp(P[0], axis=0).round(4), 'calotte', P[-1][:, 1].max().round(3))
    faux = type('', (), {'maille': lambda s, n: (None, P.reshape(-1, 3))})(); X, R, b = co.feutre(faux, N, len(P), SEG, K=72, M=46, base=6, large=.88, vague=.0013, graine=11, noeud=1.45); X = fend(X); X = co.ferme(X); m = lambda q: q.reshape(-1, 3) @ B + C
    co.pose(g, N,   # sans l'alléger : dessus et dessous du bord gardent les mêmes angles, sinon le feutre, mince de trois millimètres, se perce
         [(m(X), co.fermee(*X.shape[:2]), 0, 0), (m(R), co.fermee(*R.shape[:2]), 1, 0), (m(b), co.ouverte(*b.shape[:2]), 1, 0)], 0); descend(g, 'Leon', (-.07, 1, .06), .010); g.sauve(sys.argv[2] if len(sys.argv) > 2 else sys.argv[1])
