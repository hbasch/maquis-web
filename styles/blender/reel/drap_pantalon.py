"""Le pantalon, un vrai drap de laine qui tombe sur les jambes. D'après la photo de la ferme (Baptiste et Émile, camp C3) et celle des trois skieurs : large à la cuisse, droit au genou, le trop de longueur tassé au-dessus de la chaussette ou sur le brodequin.
Avant, le pantalon du joueur serrait au genou et gonflait au mollet comme un ballon, et ses plis étaient peints dans l'image : à la lumière douce de la neige, il avait l'air modelé dans la glaise.
python3 drap_pantalon.py <hommes_jeu.glb> <Nom> <sortie.npz> [cle=valeur…] : taille l'habit, le jette sur l'homme qui se redresse (drap.cpp), et garde la surface fine. drap_pose.py la remet ensuite dans le fichier du jeu.
Il faut /tmp/drap/gens.pkl (plis_gens.py) : les corps entiers, jambes comprises. « qui » : la graine choisie à l'œil pour chacun, parmi deux à cinq tombés.
L'ordre : plis_gens.py, drap_pantalon.py (une minute par homme), drap_pose.py (les sept d'un coup, à partir du fichier d'AVANT), jambes_bottes.py, puis outils/mailles.mjs. voir_drap.py montre un tombé sans ouvrir le jeu."""
import sys, os, pickle, subprocess, json, numpy as np; from scipy.ndimage import gaussian_filter1d; from scipy.spatial import cKDTree
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import Glb
nrm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def souder(P, T): u, i0, inv = np.unique(np.round(P, 4), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); t = inv[T]; ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); return i0, inv, t[ok], np.where(ok)[0]
def normales(X, t): n = np.zeros_like(X); f = np.cross(X[t[:, 1]] - X[t[:, 0]], X[t[:, 2]] - X[t[:, 0]]); [np.add.at(n, t[:, k], f) for k in range(3)]; return nrm(n)
def affiner(X, W, t, h):   # toute arête trop longue est partagée ; de chaque carreau on garde le triangle du jeu d'où il vient, et la place de ses coins dedans
    par = np.arange(len(t)); bc = np.tile(np.eye(3), (len(t), 1, 1)); N = normales(X, t)
    while True:
        e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); e, k = np.unique(e, axis=0, return_inverse=True); a, b = e.T; c = np.linalg.norm(X[a] - X[b], axis=1) > h
        if not c.any(): return X, W, t, par, bc
        q = np.where(c, np.cumsum(c) - 1 + len(X), -1)[k.ravel()].reshape(3, -1).T; a, b = a[c], b[c]; m = (X[a] + X[b]) / 2; pa, pb = m - N[a] * ((m - X[a]) * N[a]).sum(1)[:, None], m - N[b] * ((m - X[b]) * N[b]).sum(1)[:, None]
        X = np.concatenate([X, .4 * m + .6 * (pa + pb) / 2]); W = np.concatenate([W, (W[a] + W[b]) / 2]); t, par, bc = couper(X, t, par, bc, q); N = normales(X, t)
def couper(X, t, par, bc, q):   # q : le milieu de chaque côté (0-1, 1-2, 2-0), ou -1
    nf = (q >= 0).sum(1); T, A, B = [t[nf == 0]], [par[nf == 0]], [bc[nf == 0]]; M = (bc + np.roll(bc, -1, 1)) / 2
    def pose(i, coins):   # coins : 0, 1, 2 un coin ; 3, 4, 5 le milieu du côté 0, 1, 2
        S = np.concatenate([t[i], q[i]], 1); C = np.concatenate([bc[i], M[i]], 1); r = np.arange(len(i))[:, None]; T.append(S[r, coins]); A.append(par[i]); B.append(C[r, coins])
    for n in (1, 2):
        i = np.where(nf == n)[0]; k = np.argmax((q[i] >= 0) if n == 1 else (q[i] < 0), 1); r = lambda *j: np.stack([(k + x) % 3 + 3 * y for x, y in j], 1)
        if n == 1: pose(i, r((0, 0), (0, 1), (2, 0))); pose(i, r((0, 1), (1, 0), (2, 0)))   # le côté k est coupé
        else:   # le côté k reste entier : on coupe la pointe d'en face, puis le quadrilatère par sa diagonale la plus courte
            pose(i, r((2, 0), (2, 1), (1, 1))); S = np.concatenate([t[i], q[i]], 1); z = np.arange(len(i)); a, b, c, d = (S[z, r(x)[:, 0]] for x in ((0, 0), (1, 0), (1, 1), (2, 1))); g = np.linalg.norm(X[a] - X[c], axis=1) < np.linalg.norm(X[b] - X[d], axis=1)
            u, v = (np.where(g[:, None], r(*x), r(*y)) for x, y in ((((0, 0), (1, 0), (1, 1)), ((0, 0), (1, 0), (2, 1))), (((0, 0), (1, 1), (2, 1)), ((1, 0), (1, 1), (2, 1))))); pose(i, u); pose(i, v)
    i = np.where(nf == 3)[0]
    for c in ([0, 3, 5], [3, 1, 4], [5, 4, 2], [3, 4, 5]): pose(i, np.tile(c, (len(i), 1)))
    return np.concatenate(T), np.concatenate(A), np.concatenate(B)
def peau(V, W, q, J): R, P = q; return np.einsum('ij,jkl,il->ik', W, R, V) + W @ (P - np.einsum('jkl,jl->jk', R, J))
def deshabille(X, W, q, J): R, P = q; M = np.einsum('ij,jkl->ikl', W, R); return np.linalg.solve(M, (X - W @ (P - np.einsum('jkl,jl->jk', R, J)))[..., None])[..., 0]
def poids(A, n, N=29): W = np.zeros((n, N)); np.add.at(W, (np.arange(n)[:, None], A['_SI'].astype(int)), A['_SW'].astype(float)); return W / W.sum(1, keepdims=True)
def plie(R, PA, ID, L):   # tourne des os en plus : L = [(os, axe, degrés)], du corps vers les bouts
    R = R.copy()
    def sous(k, j):
        while k >= 0:
            if k == j: return True
            k = PA[k]
        return False
    for n, ax, a in L:
        ax = np.asarray(ax, float) / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); a = np.radians(a); ax = R[ID[n]] @ np.eye(3); M = R[ID[n]] @ (np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K) @ R[ID[n]].T
        for k in range(len(R)):
            if sous(k, ID[n]): R[k] = M @ R[k]
    return R
# la coupe : le tour de chaque jambe, en mètres, à cette part de la hauteur entre l'entrejambe (1) et la cheville (0)
COUPE = {'chaussette': ([1.0, .85, .70, .55, .42, .28, .16, 0], [.665, .635, .585, .540, .510, .475, .450, .430]), 'golf': ([1.0, .85, .70, .55, .42, .28, .16, 0], [.655, .650, .640, .635, .620, .600, .580, .55]), 'libre': ([1.0, .85, .70, .55, .42, .28, .16, 0], [.665, .635, .585, .545, .525, .510, .500, .490])}
HOMMES = {'Weygand': dict(coupe='chaussette', long=.03, bas=.24, qui=1), 'Boby': dict(coupe='golf', long=.02, bas=.20, qui=1), 'Robert': dict(coupe='libre', long=.018, bas=.12, qui=1), 'Marcel': dict(coupe='libre', long=.022, bas=.12, qui=1), 'Susz': dict(coupe='libre', long=.018, bas=.10, qui=7), 'Leon': dict(coupe='libre', long=.026, bas=.15, qui=1), 'Inconnu': dict(coupe='libre', long=.020, bas=.12, qui=2)}
if __name__ == '__main__':
    fichier, nom, sortie = sys.argv[1:4]; O = {**HOMMES[nom], **dict(a.split('=') for a in sys.argv[4:])}; o = lambda k, d: type(d)(O.get(k, d)); g = Glb(fichier); D = pickle.load(open(o('gens', '/tmp/drap/gens.pkl'), 'rb'))[nom]; J, PA, ID = D['J'], D['PA'], D['ID']; al = np.random.default_rng(o('qui', 1))
    assert not g.marque(nom + '_bas').get('drap'), nom + ' : ce fichier porte déjà le drap, partir de celui d’avant'; A, P, T = g.maille(nom + '_bas'); i0, inv, t, garde = souder(P, T); X0 = P[i0]; W0 = poids(A, len(P))[i0]; X, W, t, par, bc = affiner(X0, W0, t, o('maille', .011)); n = len(X); print(nom, 'du jeu', len(X0), 'points,', len(garde), 'carreaux ; fin', n, len(t))
    # le bord : la ceinture en haut, l'ourlet en bas
    e = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); eu, k, nb = np.unique(e, axis=0, return_inverse=True, return_counts=True); bord = np.unique(eu[nb == 1]); y = X[:, 1]; hanche = J[ID['legL'], 1]; ourlet = bord[y[bord] < hanche - .3]; taille = y.max(); bas = np.median(y[ourlet]); fend = o('fend', 0.) or min(.80, X[np.abs(X[:, 0]) < .006][:, 1].min()) ; print('taille %.3f entrejambe %.3f ourlet %.3f' % (taille, fend, bas))
    # le patron : la même forme sans ses vieux plis, à la bonne largeur, un peu trop longue
    L_ = [eu[:, 0], eu[:, 1]]; dg = np.bincount(eu.ravel(), minlength=n)[:, None]; S = X.copy(); fixe = np.zeros(n, bool); fixe[bord] = 1
    for s in range(o('lisse', 60) * 2): q = np.zeros_like(S); np.add.at(q, L_[0], S[L_[1]]); np.add.at(q, L_[1], S[L_[0]]); d = (q / dg - S) * (.5 if s % 2 == 0 else -.53); d[fixe] = 0; S = S + d
    hs = np.array([J[ID['legL'], 1], J[ID['shinL'], 1], J[ID['footL'], 1]]); coup = o('coupe', 'libre'); cy, ct = COUPE[coup]; haut_ = lambda u: bas + (fend - bas) * u; yy = np.linspace(taille, min(bas, 0), 600); Pt = S.copy(); cote = np.where(S[:, 0] > 0, 1, -1)
    for sg in (1, -1):
        m = (cote == sg) & (S[:, 1] < fend + .06); c = []; hh = np.linspace(bas, fend + .02, 40)
        for h_ in hh:   # le milieu et le rayon moyen de la jambe à cette hauteur
            b = m & (np.abs(S[:, 1] - h_) < .012); r = S[b][:, [0, 2]]; mi = (r.min(0) + r.max(0)) / 2; a = np.arctan2(r[:, 1] - mi[1], r[:, 0] - mi[0]); l = np.hypot(*(r - mi).T); k = np.floor((a + np.pi) / (2 * np.pi) * 24).astype(int) % 24; c.append((*mi, np.mean([l[k == z].mean() for z in range(24) if (k == z).any()])))
        c = gaussian_filter1d(np.array(c), 2.0, axis=0, mode='nearest'); ax = np.stack([np.interp(S[:, 1], hh, c[:, k]) for k in (0, 1)], 1); d = S[:, [0, 2]] - ax; rr = np.hypot(*d.T); th = np.arctan2(d[:, 1], d[:, 0]); r0 = np.interp(S[:, 1], [haut_(u) for u in cy[::-1]], ct[::-1]) / (2 * np.pi); rm = np.interp(S[:, 1], hh, c[:, 2]); serre = coup != 'libre'
        if serre: r0 = r0 + (rm * 1.10 - r0) * ss(bas + .10, bas + .012, S[:, 1])   # l'ourlet entre dans la laine : là, le tissu garde le tour de la chaussette, un rien froncé
        f = ss(fend + .03, fend - .10, S[:, 1]); neuf = rr / rm * r0 * (1 - .6 * f) + r0 * .6 * f; r1 = rr + (neuf - rr) * f; Pt[m, 0] = (ax[:, 0] + np.cos(th) * r1)[m]; Pt[m, 2] = (ax[:, 1] + np.sin(th) * r1)[m]   # plus bas, un tube bien rond
    ex = o('long', .05) * ss(taille - .06, taille - .20, yy) + o('bas', .25) * ss(bas + .20, bas + .05, yy); Lg = np.concatenate([[0], np.cumsum((1 + (ex[1:] + ex[:-1]) / 2) * -np.diff(yy))]); large = 1 + o('fesses', .03) * ss(taille - .05, taille - .16, S[:, 1]) * ss(fend - .05, fend + .02, S[:, 1]); Pt[:, 1] = taille - np.interp(-S[:, 1], -yy, Lg); Pt[:, 0] *= large; Pt[:, 2] = J[0, 2] + (Pt[:, 2] - J[0, 2]) * large
    # la chaîne suit la jambe
    def plat(p):   # l'inverse de la forme à plat de chaque carreau : le fil de chaîne est d1*m0 + d2*m2, le fil de trame d1*m1 + d2*m3
        e1, e2 = p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]; nf = np.cross(e1, e2); aire = np.linalg.norm(nf, axis=1) / 2; nf = nrm(nf); m = S[t].mean(1); ja = ss(fend + .10, fend - .06, m[:, 1])[:, None]; dir_ = np.zeros_like(m)
        for sg, q in ((1, 'L'), (-1, 'R')): a, b, c = J[ID['leg' + q]], J[ID['shin' + q]], J[ID['foot' + q]]; k = m[:, 0] * sg > 0; w = ss(b[1] + .10, b[1] - .10, m[:, 1])[:, None]; dir_[k] = (nrm(b - a) * (1 - w) + nrm(c - b) * w)[k]
        dir_ = nrm(dir_ * ja + np.array([0, -1., 0]) * (1 - ja)); u = nrm(dir_ - nf * (dir_ * nf).sum(1)[:, None]); v = np.cross(nf, u); a, b, c, d = (e1 * u).sum(1), (e2 * u).sum(1), (e1 * v).sum(1), (e2 * v).sum(1); det = a * d - b * c; return np.stack([d, -b, -c, a], 1) / np.maximum(det, 1e-12)[:, None], aire
    (MX, aX), (M2, aire) = plat(X), plat(Pt); bon = (aire > 1e-8) & (aX > 1e-8)
    # la pliure
    fe = {}; ke = k = None; cle = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1); opp = np.concatenate([t[:, 2], t[:, 0], t[:, 1]]); tri = np.tile(np.arange(len(t)), 3); sens = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); od = np.lexsort((cle[:, 1], cle[:, 0])); s_ = cle[od]; j = np.where((s_[1:] == s_[:-1]).all(1))[0]; i, i2 = od[j], od[j + 1]
    l2 = ((Pt[sens[i, 0]] - Pt[sens[i, 1]]) ** 2).sum(1); B = o('raide', 1.4e-5) * (1 + o('raidebas', 4. if coup == 'libre' else 0.) * ss(bas + .045, bas + .035, S[sens[i, 0], 1])); k_ = 3 * l2 * B / (aire[tri[i]] + aire[tri[i2]]); PL = np.zeros(len(i), dtype=[('q', '<i4', 4), ('k', '<f4')]); PL['q'] = np.stack([opp[i], opp[i2], sens[i, 0], sens[i, 1]], 1); PL['k'] = k_
    # ce qui tient : la ceinture, et l'ourlet dans la chaussette
    tient = ss(taille - o('ceint', .05), taille - o('ceint', .05) + .02, y)
    if coup != 'libre': tient = np.maximum(tient, ss(bas + .016, bas + .010, y) * (y < fend))
    cc = np.where((tient >= .999) & (y > hanche))[0]; dd, k = cKDTree(Pt[cc]).query(Pt); ancre = np.where(tient < .999, cc[k], -1); loin = dd * 1.012 + .001
    # le corps, les souliers, les chaussettes
    c = D['corps']; ids = np.unique([i for q in c for i in q]); mp = np.zeros(ids.max() + 1, int); mp[ids] = np.arange(len(ids)); FC = np.array([(q[0], q[1], q[2]) for q in c] + [(q[0], q[2], q[3]) for q in c if len(q) == 4]); FC = mp[FC]; XC = D['X0'][ids].astype(float); WC = D['WX'][ids]; WC = WC / WC.sum(1, keepdims=True); k = XC[:, 1] < taille + .05; NC = normales(XC, FC); XC = XC - NC * (.002 + .010 * ss(hanche - .10, hanche + .02, XC[:, 1]))[:, None]
    k &= ~((np.abs(XC[:, 0]) > .24) & (XC[:, 1] > .6)); OB = [(XC[k], NC[k], WC[k])]
    for s_ in (('_cuir', '_chaussette') if coup == 'libre' else ('_chaussette',)):   # rentré dans la laine, le pantalon ne touche que le dehors du revers
        if nom + s_ in g.noms(): a, p, f = g.maille(nom + s_); m = a['NORMAL'][:, :3] / 127.; c_ = np.where(p[:, :1] > 0, J[ID['footL']][None], J[ID['footR']][None]); de = p - c_; de[:, 1] = 0; q = (p[:, 1] < .45) & (((nrm(de) * m).sum(1) > .25) | ((m[:, 1] > .5) & (coup == 'libre'))) & ((coup == 'libre') | (p[:, 1] > bas + .004)); OB.append((p[q], nrm(m[q]), poids(a, len(p))[q]))
    XB, NB, WB = (np.concatenate(q) for q in zip(*OB)); jambe = lambda p: (np.sign(p[:, 0]) * (p[:, 1] < fend - .03)).astype('<i4'); print('corps', [len(q[0]) for q in OB])
    # les gestes : debout d'abord (plié d'emblée, l'habit se traverse derrière le genou et ne se démêle plus), accroupi à moitié, et c'est là que le trop de longueur vient (debout, il glisserait d'un bloc à la cheville), un pas, l'autre, puis debout, les pieds sous les hanches et les genoux à peine pliés. Les plis restent ceux d'une jambe droite : creusés sur une jambe pliée, ils feraient un rebord dès qu'elle se tend
    def pose(h1, g1, h2, g2, tw=0, ec=0.):   # ec : combien les jambes se rapprochent ; dans les gestes elles restent écartées, sinon les deux tissus s'accrochent
        R = plie(np.tile(np.eye(3), (len(J), 1, 1)), PA, ID, [('legL', (0, 0, 1), -ec), ('legR', (0, 0, 1), ec), ('legL', (1, 0, 0), -h1), ('shinL', (1, 0, 0), g1), ('footL', (1, 0, 0), h1 - g1), ('legR', (1, 0, 0), -h2), ('shinR', (1, 0, 0), g2), ('footR', (1, 0, 0), h2 - g2), ('hips', (0, 1, 0), tw)]); q = np.zeros_like(J); q[0] = J[0]
        for j in range(1, len(J)): q[j] = q[PA[j]] + R[PA[j]] @ (J[j] - J[PA[j]])
        return R, q - [0, min(q[ID['footL'], 1], q[ID['footR'], 1]) - J[ID['footL'], 1], 0]
    z = o('geste', 1.35); u = al.uniform(.8, 1.2, 8) * z; CL = [(0, pose(2, 4, 2, 4)), (4, pose(2, 4, 2, 4)), (18, pose(34 * u[0], 58 * u[0], 22 * u[1], 44 * u[1])), (30, pose(34 * u[0], 58 * u[0], 22 * u[1], 44 * u[1])), (44, pose(4, 6, 26 * u[2], 40 * u[2], 6 * u[3])), (61, pose(26 * u[4], 40 * u[4], 3, 6, -7 * u[5])), (78, pose(4, 7, 5, 9, 3 * z, 2.)), (92, pose(3, 6, 4, 8, 0, 3.))]
    but = np.stack([peau(X, W, q, J) for _, q in CL]); depart = peau(X, W, CL[0][1], J); corps = np.stack([peau(XB, WB, q, J) for _, q in CL]); NCo = np.stack([nrm(np.einsum('ij,jkl,il->ik', WB, q[0], NB)) for _, q in CL]); depart = depart + al.normal(0, .0006, depart.shape)
    images = o('images', 134); f4 = lambda a: np.ascontiguousarray(a, '<f4').tobytes(); TR = np.zeros(int(bon.sum()), dtype=[('t', '<i4', 3), ('m', '<f4', 4), ('m0', '<f4', 4), ('m1', '<f4', 4), ('a', '<f4')]); TR['t'] = t[bon]; TR['m0'] = MX[bon]; TR['m1'] = M2[bon]; TR['a'] = aire[bon]; TR = TR[al.permutation(len(TR))]; PL = PL[al.permutation(len(PL))]
    dos = o('dos_', '/tmp/drap2'); en, so = f'{dos}/{nom}.in', f'{dos}/{nom}.out'
    with open(en, 'wb') as h_: h_.write(np.array([n, len(TR), len(PL), len(XB), len(CL), images, o('pas', 24), 0], '<i4').tobytes() + f4([o('tend', 900.), o('comp', 260.), o('biais', 22.), o('masse', .42), o('frotte', .6), o('ep', .0045), o('soi', .0068), o('air', 1.2), .012, o('fige', 40.), .03, o('grandir', 26.), o('visco', .2), o('g', 3.), fend - .05, o('debut', 9.), o('seuil', .18), o('taux', .018), 0, 0]) + TR.tobytes() + PL.tobytes() + f4(tient) + f4([q[0] for q in CL]) + f4(depart) + f4(X) + f4(Pt) + f4(but) + f4(corps) + f4(NCo) + ancre.astype('<i4').tobytes() + f4(loin) + jambe(X).tobytes() + jambe(XB).tobytes())
    exe = f'{dos}/drap'
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(ICI + '/drap.cpp'): subprocess.run(['g++', '-O3', '-march=native', '-ffast-math', '-fopenmp', ICI + '/drap.cpp', '-o', exe], check=True)
    subprocess.run([exe, en, so], check=True); Y, VI = np.fromfile(so, '<f4').reshape(2, -1, 3).astype(float); Z = deshabille(Y, W, CL[-1][1], J); print('déplacé de', np.percentile(np.linalg.norm(Z - X, axis=1), [50, 90, 99]).round(3), 'm')
    np.savez_compressed(sortie, nt=len(T), X=X, Z=Z, Y=Y, VI=VI, Pt=Pt, S=S, W=W, t=t, par=garde[par], bc=bc, tient=tient, fend=fend, bas=bas, taille=taille)
