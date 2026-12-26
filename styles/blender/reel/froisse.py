# froisse.py <hommes_jeu.glb> <Nom> <image> [dossier] : les petits plis d'une chemise portée des jours, ajoutés à l'image d'un habit (hab_<image>_n.webp, son relief, et hab_<image>_d.webp, l'ombre au fond des plis).
# plis_tombe.py fait retomber le tissu par carreaux d'un centimètre : il donne les grands plis, et rien de plus petit que trois doigts. À côté des photos du camp C3, les chemises avaient l'air de feutre gonflé.
# Ici la maille du jeu est coupée en carreaux de cinq millimètres, taillée un peu trop longue là où un habit se tasse (à la ceinture, au coude, à l'aisselle, au-dessus de la manchette), et froisse.cpp cherche comment elle se plisse. Une minute par habit. L'image est la seule à changer.
# Une seule fois par image, en dernier (voir l’ordre en tête de plis_veste.py). Les images de départ : celles du commit d'avant (git show).
import sys, os, subprocess, tempfile, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import Glb, bruit; from PIL import Image; from scipy.ndimage import gaussian_filter; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); T_ = 2048
O = dict(a.split('=') for a in sys.argv[1:] if '=' in a); ar = [a for a in sys.argv[1:] if '=' not in a]; o = lambda k, d: type(d)(O.get(k, d))
fichier, nom, image = ar[:3]; dossier = ar[3] if len(ar) > 3 else ICI + '/../../assets/reel'; sortie = o('vers', dossier)
# ce qui change d'un tissu à l'autre. plie : la raideur, donc la largeur des plis ; dehors, dedans : jusqu'où la toile s'écarte de l'habit, en mètres ; creux : la force de l'ombre ; force : la pente ajoutée
TISSU = {'Robert': dict(sorte='chemise', ceint=1.0448), 'Inconnu': dict(sorte='chemise', ceint=1.0678), 'Susz': dict(sorte='chemise', ceint=1.0975), 'Leon': dict(sorte='veste', ceint=0.)}[nom]; VESTE = TISSU['sorte'] == 'veste'
A, P, T = Glb(fichier).maille(nom + '_haut'); J = np.load(f'{ICI}/../data/pull_{nom}.npz')['J']; uv = A['TEXCOORD_0'].astype(float) / 65535; W = np.zeros((len(P), 29)); np.add.at(W, (np.arange(len(P))[:, None], A['_SI'].astype(int)), A['_SW'].astype(float)); W /= W.sum(1, keepdims=True)
u, i0, inv = np.unique(np.round(P, 4), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); X = P[i0]; W = W[i0]; genre = A['COLOR_0'][i0, 2] / 255.; t = inv[T]; ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); T, t = T[ok], t[ok]; UV = uv[T]
def normales(X, t):
    n = np.zeros_like(X)
    for k in range(3): a, b, c = X[t[:, k]], X[t[:, (k + 1) % 3]], X[t[:, k - 1]]; e, f = nrm(b - a), nrm(c - a); np.add.at(n, t[:, k], nrm(np.cross(b - a, c - a)) * np.arccos(np.clip((e * f).sum(1), -1, 1))[:, None])
    return nrm(n)
N = normales(X, t); s_ = np.sign((N * nrm(np.stack([np.bincount(inv, A['NORMAL'][:, c] / 127., len(X)) for c in range(3)], 1))).sum(1).mean()); N *= s_
MAILLE = o('maille', .0125 if VESTE else .0062)
while True:   # toute arête trop longue est partagée, les milieux posés sur la surface arrondie : des carreaux partout de la même taille, sinon les plis suivent la maille
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); e, k = np.unique(e, axis=0, return_inverse=True); a, b = e.T; c = np.linalg.norm(X[a] - X[b], axis=1) > MAILLE
    if not c.any(): break
    q = np.where(c, np.cumsum(c) - 1 + len(X), -1)[k.ravel()].reshape(3, -1).T; a, b = a[c], b[c]; m = (X[a] + X[b]) / 2; pa, pb = m - N[a] * ((m - X[a]) * N[a]).sum(1)[:, None], m - N[b] * ((m - X[b]) * N[b]).sum(1)[:, None]
    X = np.concatenate([X, .4 * m + .6 * (pa + pb) / 2]); N = nrm(np.concatenate([N, N[a] + N[b]])); W = np.concatenate([W, (W[a] + W[b]) / 2]); genre = np.concatenate([genre, (genre[a] + genre[b]) / 2]); nf = (q >= 0).sum(1); S = [(t[nf == 0], UV[nf == 0])]
    def met(choix, dec, L):   # tourne les triangles pour les ramener au même cas, puis les coupe ; 3, 4, 5 : les milieux des arêtes 01, 12, 20
        r = (np.arange(3)[None] + dec[:, None]) % 3; l = np.arange(len(r))[:, None]; p = np.concatenate([t[choix][l, r], q[choix][l, r]], 1); v = UV[choix][l, r]; v = np.concatenate([v, (v + np.roll(v, -1, 1)) / 2], 1); S.extend((p[:, i], v[:, i]) for i in L)
    z = nf == 3; met(z, np.zeros(z.sum(), int), [[0, 3, 5], [3, 1, 4], [5, 4, 2], [3, 4, 5]]); z = nf == 1; met(z, (q[z] >= 0).argmax(1), [[0, 3, 2], [3, 1, 2]]); z = nf == 2; met(z, (q[z] < 0).argmax(1), [[2, 5, 4], [0, 1, 4], [0, 4, 5]]); t, UV = (np.concatenate(v) for v in zip(*S))
E = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); E, nb = np.unique(np.sort(E, 1), axis=0, return_counts=True); d = X[E[:, 1]] - X[E[:, 0]]; L = np.linalg.norm(d, axis=1); print(nom, 'points', len(X), 'fils', len(E), 'arête mm', (np.percentile(L, [10, 50, 90]) * 1000).round(1))
# où le tissu a du trop, et dans quel sens
M = (X[E[:, 0]] + X[E[:, 1]]) / 2; We = (W[E[:, 0]] + W[E[:, 1]]) / 2; n = nrm(N[E[:, 0]] + N[E[:, 1]]); d = nrm(d); b1 = bruit(M / .055, 1); b2 = bruit(M / .11, 2); cou = J[3][1]; ex = np.zeros(len(E)); K = o('trop', 1.); ROUL = nom == 'Robert'
if ROUL: e = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (len(X),) * 2); e = connected_components(e, directed=False)[1]; rl_ = (e != np.bincount(e).argmax()).astype(float)   # ses manches roulées sont des morceaux à part
def dans(axe): a = np.broadcast_to(np.asarray(axe, float), M.shape); a = nrm(a - n * (a * n).sum(1)[:, None]); return (d * a).sum(1) ** 2, (d * np.cross(n, a)).sum(1) ** 2   # la part du fil le long de l'axe, et en travers
bras = {q: We[:, i].sum(1) for q, i in (('L', [6, 7, 8, 9]), ('R', [12, 13, 14, 15]))}; br = np.clip(bras['L'] + bras['R'], 0, 1); tr = 1 - ss(.35, .75, br); y = M[:, 1]; h = y - TISSU['ceint']; lo, tv = dans((0, 1, 0)); doux = .35 + 1.3 * b1
if VESTE:   # une laine épaisse et doublée : rien aux revers ni entre les épaules, des plis larges au creux des reins, sous les bras et au coude
    dos = ss(.02, -.03, M[:, 2]); cr = J[1][1] + .07; ph = 5. * bruit(M / .17, 5); v_ = nrm(np.array([0, 1., 0]) - n * n[:, 1:2]); va = (d * (np.cos(ph)[:, None] * v_ + np.sin(ph)[:, None] * np.cross(n, v_))).sum(1) ** 2
    ex += tr * (.030 * va * doux * (.15 + .85 * ss(.22, .06, y - cr)) + dos * .065 * np.exp(-((y - cr) / .055) ** 2) * lo * doux + dos * .008 * np.exp(-((y - cr - .20) / .10) ** 2) * lo * b2)
else:
    v_ = nrm(np.array([0, 1., 0]) - n * n[:, 1:2]); ph = 5.5 * bruit(M / .13, 5); va = np.cos(ph)[:, None] * v_ + np.sin(ph)[:, None] * np.cross(n, v_); va = (d * va).sum(1) ** 2   # un sens qui change d'un endroit à l'autre : un tissu porté ne se froisse pas en vagues parallèles
    ex += tr * (.034 * doux * va * ss(cou - .02, cou - .16, y) + .006 + .15 * ss(.085, .0, h) * tv * (.45 + 1.1 * b1) + .045 * ss(.17, .05, h) * ss(-.01, .03, h) * lo * doux)
cote = np.ones(len(X))   # de quel côté de la manche on est : le signe de l'angle autour du bras
for q, sg, ia, jf, jh in (('L', 1, 6, 7, 8), ('R', -1, 12, 13, 14)):
    if ROUL: a_ = nrm(J[jh] - J[jf]); y_ = np.cross(a_, nrm(np.cross(a_, [0, 0, 1.]))); c_ = X[:, 0] * sg > .2; cote[c_] = np.sign((X[c_] - J[jf]) @ y_)
    a, b, c = J[ia], J[jf], J[jh]; r = M - (a + [sg * -.015, -.075, 0]); l = np.linalg.norm(r, axis=1); rl, rt = dans(r); ex += tr * (.055 if VESTE else .075) * ss(.24, .07, l) * rt * doux * (r[:, 1] < .06)   # tiré vers l'aisselle : des plis en éventail
    m = ss(.35, .75, bras[q]); roul = rl_[E].min(1) if ROUL else 0.; l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c - b); u1, u2 = (b - a) / l1, (c - b) / l2; t1, t2 = (M - a) @ u1, (M - b) @ u2; f = ss(-.03, .03, t2); k = np.where(t2 > 0, l1 + t2, np.minimum(t1, l1)); ax = nrm(u1 * (1 - f)[:, None] + u2 * f[:, None]); al, at = dans(ax)
    ti = np.broadcast_to(ax, M.shape); ti = nrm(ti - n * (ti * n).sum(1)[:, None]); tw = np.cross(n, ti); bi = o('biais', .55) * (1 if q == 'L' else -1); de = (d * nrm(ti + tw * bi)).sum(1) ** 2   # en biais : une manche se tord autour du bras
    fin = np.percentile(k[(m > .9) & (genre[E[:, 0]] < .3)], 97); creuxc = nrm(u2 - u1); dedans = ss(-.4, .6, (n @ creuxc)); co = np.exp(-((k - l1) / (.050 if VESTE else .055)) ** 2); po = np.exp(-((k - fin + .035) / .045) ** 2)
    ex += m * (((.012 + .13 * co * (.35 + .9 * dedans) + .05 * po) * de if VESTE else (.030 + .13 * co * (.35 + .8 * dedans) + .085 * po) * de + .035 * po * at + .012) * doux) * (1 - roul) + roul * (.05 * at + .05 * al) * (.3 + 1.4 * b1)
ex *= K; bas = 1 - ss(.35, .75, genre[E].mean(1)); ex *= bas   # la chemise vue sous la veste ne bouge pas
# ce qui est cousu, repassé ou pressé reste plat : le col, la patte de boutonnage, les bords
v = np.ones(len(X)); bord = np.unique(E[nb == 1]); libre = np.full(len(X), 99.); libre[bord] = 0
for _ in range(8): np.minimum.at(libre, E[:, 0], libre[E[:, 1]] + 1); np.minimum.at(libre, E[:, 1], libre[E[:, 0]] + 1)
v *= ss(cou - .005, cou - .035, X[:, 1]) * np.where(genre > .3, 0, 1); v *= 1 - .8 * ss(.024, .014, np.abs(X[:, 0])) * (X[:, 2] > .03) * (not VESTE)
if VESTE: v *= 1 - (1 - .45 * ss(.09, .12, np.abs(X[:, 0]))) * ss(.02, .05, X[:, 2]) * (1 - ss(.35, .75, W[:, [6, 7, 8, 12, 13, 14]].sum(1)))   # le devant : revers et boutons restent plats, les flancs à demi
ho, de_ = (.0100, .0045) if VESTE else (.0062, .0028); bl = 0 if VESTE else ss(.10, .02, X[:, 1] - TISSU['ceint']) * ss(-.02, .0, X[:, 1] - TISSU['ceint'])
dehors, dedans_ = (ho * (.15 + .85 * v) * o('haut', 1.)).astype('f4'), ((de_ + .003 * bl) * (.15 + .85 * v) * o('haut', 1.)).astype('f4'); ex *= v[E].mean(1)
rep = L * (1 + ex); x0 = X + N * ((bruit(X / .011, 7) - .5) * .0022 * v)[:, None]; i = np.concatenate([E[:, 0], E[:, 1]]); j = np.concatenate([E[:, 1], E[:, 0]]); q = np.argsort(i, kind='stable'); de = np.concatenate([[0], np.cumsum(np.bincount(i, minlength=len(X)))])
exe = '/tmp/froisse'; src = ICI + '/froisse.cpp'
if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src): subprocess.run(['g++', '-O3', '-march=native', src, '-o', exe], check=True)
lm = np.bincount(E.ravel(), np.repeat(L, 2), len(X)) / np.maximum(np.bincount(E.ravel(), minlength=len(X)), 1); plie = np.minimum(o('plie', .75 if VESTE else .32) * (.0045 / np.maximum(lm, .001)) ** 3, .95)   # la même raideur, que la maille soit fine ou large
rng = np.random.default_rng(3); me = rng.permutation(len(E)); F = np.zeros(len(E), [('a', '<i4'), ('b', '<i4'), ('l', '<f4')]); F['a'], F['b'], F['l'] = E[me, 0], E[me, 1], rep[me]; f = tempfile.mktemp()
with open(f, 'wb') as s: s.write(np.array([len(X), len(E), o('tours', 400), len(j)], '<i4').tobytes() + np.array([1., o('pousse', .9), o('colle', .004 if VESTE else .010), 0], '<f4').tobytes() + X.astype('<f4').tobytes() + N.astype('<f4').tobytes() + x0.astype('<f4').tobytes() + plie.astype('<f4').tobytes() + dehors.tobytes() + dedans_.tobytes() + F.tobytes() + de.astype('<i4').tobytes() + j[q].astype('<i4').tobytes())
subprocess.run([exe, f, f + 's'], check=True); Y = np.fromfile(f + 's', '<f4').reshape(-1, 3).astype(float); os.remove(f); os.remove(f + 's'); z = ((Y - X) * N).sum(1)
moy = lambda a: np.bincount(E[:, 0], a[E[:, 1]], len(a)) + np.bincount(E[:, 1], a[E[:, 0]], len(a)); dg = np.bincount(E.ravel(), minlength=len(X))
for _ in range(o('lisse', 1)): z = .5 * z + .5 * moy(z) / dg
serre = ss(.0032, .0018, lm)   # là où la maille est toute petite (un repli repassé), un rien fait une griffure
for _ in range(25): z = z + (moy(z) / dg - z) * .5 * serre
def flou(a, k):
    for _ in range(k): a = .5 * a + .5 * moy(a) / dg
    return a
cr = np.tanh((flou(z, 14) - z) / .0011) * .6 + np.tanh((flou(z, 60) - z) / .0022) * .4; print('écart mm', (np.percentile(z, [1, 25, 50, 75, 99]) * 1000).round(2), 'trop', (np.percentile(ex, [5, 50, 95]) * 100).round(1), '%')
# la pente, point par point, puis dans l'image : le même repère que plis_cuit.py
a, b, c = X[t[:, 0]], X[t[:, 1]], X[t[:, 2]]; nf = np.cross(b - a, c - a); ai = np.linalg.norm(nf, axis=1, keepdims=True); nf /= ai + 1e-15; g = (np.cross(nf, c - b) * z[t[:, 0], None] + np.cross(nf, a - c) * z[t[:, 1], None] + np.cross(nf, b - a) * z[t[:, 2], None]) / (ai + 1e-12); G = np.zeros_like(X); [np.add.at(G, t[:, k], g * ai) for k in range(3)]; G /= np.maximum(np.bincount(t.ravel(), np.repeat(ai[:, 0], 3), len(X)), 1e-12)[:, None]
r1, r2 = b - a, c - a; d1, d2 = UV[:, 1] - UV[:, 0], UV[:, 2] - UV[:, 0]; g1, g2 = np.cross(r2, nf), np.cross(nf, r1); U_ = g1 * d1[:, :1] + g2 * d2[:, :1]; V_ = g1 * d1[:, 1:] + g2 * d2[:, 1:]; s = 1 / np.sqrt(np.maximum((U_ ** 2).sum(1), (V_ ** 2).sum(1)) + 1e-30)[:, None]; U_, V_ = U_ * s, V_ * s; demi = np.ones(len(t), bool) if not ROUL else ~((rl_[t].min(1) > 0) & (UV[:, :, 0].max(1) < 440 / T_) & (cote[t].mean(1) < 0)); okk = demi & (ai[:, 0] > 1e-10) & (np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) > 1e-11)
eff = np.zeros(len(X)) if VESTE else ss(.085, .055, X[:, 1] - TISSU['ceint']) * (np.abs(X[:, 0]) < .24) * (1 - ss(.3, .6, W[:, [6, 7, 8, 9, 12, 13, 14, 15]].sum(1)))   # au ras de la ceinture la maille a changé (sangles.py, rentre) : les plis cuits avant ne tombent plus au bon endroit, on les efface
som = np.zeros((T_ * T_, 4)); po = np.zeros(T_ * T_); k_ = 5; bc = np.array([(i + 1 / 3, j + 1 / 3) for i in range(k_) for j in range(k_ - i)]) / k_; bc = np.c_[bc, 1 - bc.sum(1)]; bc = bc[bc[:, 2] > 0]; force = o('force', 1.)
for w in bc:
    p = np.einsum('k,ikj->ij', w, UV); m = nrm(np.einsum('k,ikj->ij', w, N[t])); gg = np.einsum('k,ikj->ij', w, G[t]) * force; nn = nrm(m - gg); tt = U_ - m * (U_ * m).sum(1, keepdims=True); bb = V_ - m * (V_ * m).sum(1, keepdims=True); S = np.stack([tt, bb, m], 2); k2 = okk & (np.abs(np.linalg.det(S)) > 1e-3); r = nrm(np.linalg.solve(S[k2], nn[k2][..., None])[..., 0]); r = r[:, :2] / np.maximum(r[:, 2:], .25); r *= np.minimum(1, .85 / np.maximum(np.linalg.norm(r, axis=1, keepdims=True), 1e-6)); px = np.clip((p[k2] * T_).astype(int), 0, T_ - 1); k3 = px[:, 1] * T_ + px[:, 0]
    for c in range(2): som[:, c] += np.bincount(k3, r[:, c], T_ * T_)
    som[:, 2] += np.bincount(k3, (cr[t] @ w)[k2], T_ * T_); som[:, 3] += np.bincount(k3, (eff[t] @ w)[k2], T_ * T_); po += np.bincount(k3, minlength=T_ * T_)
som = som.reshape(T_, T_, 4); po = po.reshape(T_, T_); m = po > 0; R = np.where(m[..., None], som / np.maximum(po, 1)[..., None], 0)
for r in (1, 2, 4, 8): k = gaussian_filter(m * 1., r); v_ = (~m) & (k > .03); R[v_] = np.stack([gaussian_filter(R[..., c] * m, r) for c in range(4)], -1)[v_] / k[v_][:, None]; m |= v_
im = np.asarray(Image.open(f'{dossier}/hab_{image}_n.webp').convert('RGB').resize((T_, T_)), 'f4') / 127.5 - 1; im = im.copy(); im[60:220, :440] = (0, 0, 1) if ROUL else im[60:220, :440]; s = im[..., :2] / np.maximum(im[..., 2:], .3) * (1 - .9 * R[..., 3:]) + R[..., :2]; l = np.linalg.norm(s, axis=-1, keepdims=True); s *= np.minimum(1, 1.25 / np.maximum(l, 1e-6)); q = np.concatenate([s, np.ones_like(s[..., :1])], -1); q /= np.linalg.norm(q, axis=-1, keepdims=True); os.makedirs(sortie, exist_ok=True)
Image.fromarray(np.clip(q * 127.5 + 128, 0, 255).astype('u1')).save(f'{sortie}/hab_{image}_n.webp', quality=o('Q', 86), method=6)
D = np.array(Image.open(f'{dossier}/hab_{image}_d.webp').convert('RGB'), 'f4'); k = T_ // len(D); D[60 // k:220 // k, :440 // k] = np.median(D[4 // k:28 // k, 4 // k:28 // k], (0, 1)) if ROUL else D[60 // k:220 // k, :440 // k]; ef = np.asarray(Image.fromarray(R[..., 3].astype('f4')).resize(D.shape[1::-1], Image.BOX))[..., None]; D = D + (np.clip(D, .93 * np.median(D[ef[..., 0] > .5], 0), None) - D) * ef * (nom != 'Susz') if (ef > .5).any() else D; C = np.asarray(Image.fromarray(gaussian_filter(R[..., 2], 1).astype('f4')).resize(D.shape[1::-1], Image.BOX)); K = o('creux', .55 if VESTE else .60); D = D * (1 - K * (.36 * np.maximum(C, 0) + .22 * np.minimum(C, 0)))[..., None]; Image.fromarray(np.clip(D + .5, 0, 255).astype('u1')).save(f'{sortie}/hab_{image}_d.webp', quality=88, method=6)
print('pente', np.percentile(np.linalg.norm(R[..., :2][m], axis=1), [50, 90, 99]).round(2), 'ombre', np.percentile(C, [1, 99]).round(2), [os.path.getsize(f'{sortie}/hab_{image}_{k}.webp') for k in 'nd'])
