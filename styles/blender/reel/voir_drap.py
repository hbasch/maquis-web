# voir_drap.py sortie.jpg champ(Y|Z|Pt|S|X) angles fichier.npz… [m=.62] [c=0,.6,0] : la surface fine, sans le jeu
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np; from voir_habit import vue; from drap_pantalon import normales; from PIL import Image
opt = dict(a.split('=') for a in sys.argv[1:] if '=' in a); ar = [a for a in sys.argv[1:] if '=' not in a]; out, ch, ang = ar[:3]; ang = [float(x) for x in ang.split(',')]; L = []; c = [float(x) for x in opt.get('c', '0,.6,0').split(',')]; W = int(opt.get('W', 460))
for f in ar[3:]:
    D = np.load(f)
    for k in ch.split('+'): X, t = D[k], D['t']; N = normales(X, t); R = [vue(X, N, t, a, W, int(W * float(opt.get('r', 1.25))), c, float(opt.get('m', .40)), float(opt.get('rouge', 1)), (.40, .32, .22), sol=(-.6, .6, .5)) for a in ang]; print(f, k, 'envers', [r[1] for r in R]); L.append(np.concatenate([r[0] for r in R], 1))
Image.fromarray(np.concatenate(L)).save(out, quality=90)
