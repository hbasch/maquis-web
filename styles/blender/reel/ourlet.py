# ourlet.py <hommes_jeu.glb> : le bas des pantalons longs suit la jambe plus que le pied.
# Un genou en terre, le pied se dresse sur ses orteils : l'ourlet, qui le suivait aux trois quarts, s'ouvrait en nageoire et cachait la chaussure.
# Seuls les poids changent (os 18 et 22 : la jambe ; 19 et 23 : le pied). Corrigé sur place, une seule fois (le fichier s'en souvient). À passer après chaussettes.py.
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
PART = .38   # ce que l'ourlet garde du mouvement du pied
g = Glb(sys.argv[1])
if g.J.get('extras', {}).get('ourlet'): sys.exit('ourlet déjà fait')
for q in ('Susz', 'Robert', 'Marcel', 'Leon', 'Inconnu'):
    m, nd = g._m(q + '_bas'); A, P, F = g.maille(q + '_bas'); J, W = A['_SI'].astype(int), A['_SW'].astype(float); T = np.iinfo(A['_SW'].dtype).max; W = W / W.sum(1, keepdims=True); n = 0
    for i in np.where(P[:, 1] < .30)[0]:
        for pied, jambe in ((19, 18), (23, 22)):
            k = np.where((J[i] == pied) & (W[i] > 0))[0]
            if not len(k): continue
            r = W[i, k].sum() * (1 - PART); W[i, k] *= PART; c = np.where((J[i] == jambe) & (W[i] > 0))[0]
            if len(c): W[i, c[0]] += r
            else: c = int(np.argmin(W[i])); W[i, c] = r; J[i, c] = jambe   # la jambe n'y était pas encore
            n += 1
    w = np.round(W / W.sum(1, keepdims=True) * T); e = T - w.sum(1); w[np.arange(len(w)), w.argmax(1)] += e   # la somme reste exacte
    A['_SI'], A['_SW'] = J.astype(A['_SI'].dtype), w.astype(A['_SW'].dtype); p = m['primitives'][0]['attributes']; genre = {k: g.J['accessors'][i] for k, i in p.items()}
    for k in p: p[k] = g._ajoute(A[k], 34962, genre[k]['type'], bool(genre[k].get('normalized')))   # tous réécrits : les octets d'avant s'en vont
    print(q, n, 'points')
g.J['extras'] = {**g.J.get('extras', {}), 'ourlet': 1}; g.sauve(sys.argv[1])
