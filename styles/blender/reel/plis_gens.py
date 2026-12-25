# construit les hommes du jeu (sans export) et range leurs habits au repos
import sys, os, pickle, time, numpy as np; os.environ['SANS_PLIS'] = '1'   # l'habit au repos, sans les plis déjà calculés
R = '/home/user/maquis-web/styles/blender/reel'; sys.path[:0] = [R, R + '/..']; sys.argv = ['hommes_reel.py', 'jeu', '/tmp/drap']
t0 = time.time(); src = open(R + '/hommes_reel.py').read().split("\nB0=H.Homme")[0].replace('__file__', repr(R + '/hommes_reel.py')); g = {'__name__':'g'}; exec(compile(src, 'hr', 'exec'), g); H = g['H']; H.Homme = g['Vrai']; import tenues
# un seul homme à la fois : on garde les lignes de fabriquer()
import inspect
T = H.fabriquer(); print('hommes', [h.nom for h in T], round(time.time() - t0, 1))
out = {}
for h in T:
    d = dict(nom=h.nom, J=h.J, PA=H.PA, ID=H.ID, X0=h.X0, WX=H.W, corps=[f for f, k in zip(H.F, H.FT) if k == 'body'], id0=h.id0, parts={}, uvf={})
    for m in ('bas', 'haut', 'cuir', 'metal', 'foulard', 'chaussette', 'peau'):
        if m in h.parts: d['parts'][m] = [(V, F, A, W) for V, F, A, W, M in h.parts[m]]
        if m in h.uvf: d['uvf'][m] = h.uvf[m]
    out[h.nom] = d; print(h.nom, {m:[(len(v[0]), len(v[1])) for v in p] for m, p in d['parts'].items()}, 'taille', round(h.X0[:13380, 1].max(), 3))
pickle.dump(out, open(os.environ.get('GENS', '/tmp/drap/gens.pkl'), 'wb'))
