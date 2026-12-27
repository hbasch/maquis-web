# manchettes.py <hommes_jeu.glb> : les manches finissent au poignet. Elles descendaient de deux à trois centimètres sur la main : dès que le poignet pliait (une bûche dans les bras, le manche de la hache), la main restait dans la manche et le pouce passait au travers.
# Le bord remonte d'un bloc avec sa manchette ou ses côtes, l'avant-bras se tasse au-dessus. La peau commence cinq centimètres plus haut : rien ne se découvre. La manche suit moins la main, et l'avant-bras caché maigrit : plus de trou au poignet plié. Après épaules.py et froisse.py ; une seule fois, le fichier s'en souvient. Refaire ensuite accroupi.py (la maille a changé de points).
import sys, os, json, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import Glb, TYPES; from repasse import ecrit
g = Glb(sys.argv[1]); X_ = g.J.setdefault('extras', {})
if X_.get('manchettes'): sys.exit('manchettes : déjà fait')
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); HAUT, BORD = .19, .055   # du poignet, en remontant : où la manche commence à se tasser, et la manchette qui glisse d'un bloc
MAIN, FIN = .35, .2   # ce que la manche garde du mouvement de la main (au tiers, le poignet plié en creusait un côté et la peau perçait), et ce dont l'avant-bras caché maigrit
def sur_place(nom, k, v):   # mêmes octets, même échelle (les formes du visage en dépendent), le fichier ne grossit pas
    i = g._m(nom)[0]['primitives'][0]['attributes'][k]; q = g.J['accessors'][i]; o = g.J['bufferViews'][q['bufferView']]; t = np.dtype('<' + TYPES[q['componentType']]); c = v.shape[1]; assert sum(i in e['primitives'][0]['attributes'].values() for e in g.J['meshes']) == 1
    np.ndarray((q['count'], c), t, g.B, o.get('byteOffset', 0) + q.get('byteOffset', 0), (o.get('byteStride') or t.itemsize * c, t.itemsize))[:] = v.astype(t)
for h in json.load(open(ICI + '/../../assets/reel/hommes_jeu.json'))['h']:
    if h['nom'] in ('Robert', 'Inconnu'): continue   # manches retroussées ; et Léon, dont la peau commence au poignet
    nom = h['nom'] + '_haut'; j = np.array(h['j']); A, P, T = g.maille(nom); X = P.copy(); S = A['_SW'].astype(float); S /= S.sum(1, keepdims=True); I = A['_SI'].astype(int); B, Q, _ = g.maille(h['nom'] + '_peau'); Y = Q.copy(); Sp = B['_SW'] / B['_SW'].sum(1, keepdims=True); Ip = B['_SI'].astype(int)
    for a, b in ((7, 8), (13, 14)):
        d = j[b] - j[a]; L = np.linalg.norm(d); d /= L; w = ss(.3, .7, (np.isin(I, (a, b, b + 1)) * S).sum(1)); u = (P - j[a]) @ d; de = float(u[w > .5].max() - L); r = max(0., de + .004); k = w * ss(L - HAUT, L - BORD, u); X -= np.outer(k * r, d)
        doigts = np.isin(I, (b, b + 1, b + 2, *((25, 26) if a == 7 else (27, 28)))); f = 1 - (1 - MAIN) * ss(-.16, -.06, u - k * r - L) * w; rend = (S * doigts).sum(1) * (1 - f); S = np.where(doigts, S * f[:, None], S); c = np.where((I == a).any(1), (I == a).argmax(1), S.argmin(1)); n = np.arange(len(I)); v = rend > 1e-6
        S[n[v], c[v]] = np.where(I[n, c] == a, S[n, c], 0)[v] + rend[v]; I[n[v], c[v]] = a
        up = (Q - j[a]) @ d; kp = ((np.isin(Ip, (a, b)) * Sp).sum(1) > .5) * FIN * ss(-.008, -.03, up - L); Y -= ((Q - j[a]) - np.outer(up, d)) * kp[:, None]; print(nom, a, round(de * 100, 1), 'cm de trop')
    ecrit(g, nom, X, A['NORMAL'].astype(float)[:, :3] / 127); e = np.round(S / S.sum(1, keepdims=True) * 255); e[np.arange(len(e)), e.argmax(1)] += 255 - e.sum(1); sur_place(nom, '_SI', I); sur_place(nom, '_SW', e)
    nd = g._m(h['nom'] + '_peau')[1]; sur_place(h['nom'] + '_peau', 'POSITION', np.round((Y - nd['translation']) / nd['scale'] * 32767).clip(-32767, 32767))
X_['manchettes'] = 1; g.sauve(sys.argv[1])
