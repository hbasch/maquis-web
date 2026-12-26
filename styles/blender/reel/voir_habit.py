# voir_habit.py <sortie.jpg> <Nom_haut> <poses> <angles> <fichier.glb…> [m=.36] [c=0,1.27,0] [W=420] [J=poses.json] : un habit dans les vraies poses du jeu, une ligne par fichier et par pose, sans ouvrir le jeu.
# Rouge : l'envers du tissu, donc un repli ou un trou. Les poses (data/poses.json, Marcel et le joueur) sont les matrices des os relevées dans le jeu par outils/poses_os.js. Une seconde par essai, au lieu d'une minute et demie.
#   python3 voir_habit.py /tmp/a.jpg Marcel_haut Marcel:repos,Marcel:marche 2.3,2.7,3.14,3.6,4.1 avant.glb apres.glb
import sys, os, json, ctypes, subprocess, numpy as np
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); from glb import Glb; from PIL import Image
SO = '/tmp/libvoir_habit.so'
if not os.path.exists(SO) or os.path.getmtime(SO) < os.path.getmtime(ICI + '/voir_habit.cpp'): subprocess.run(['g++', '-O2', '-shared', '-fPIC', '-o', SO, ICI + '/voir_habit.cpp'], check=True)
L_ = ctypes.CDLL(SO); f32 = np.ctypeslib.ndpointer('f4', flags='C'); L_.rend.argtypes = [ctypes.c_int] * 4 + [f32, f32, f32, np.ctypeslib.ndpointer('i4', flags='C'), f32, np.ctypeslib.ndpointer('u1', flags='C'), np.ctypeslib.ndpointer('u1', flags='C')]
def peau(A, M, P):   # la même pose que le jeu
    w = A['_SW'].astype(float); w /= w.sum(1, keepdims=True); X = np.zeros_like(P); N = np.zeros_like(P); n = A['NORMAL'].astype(float)[:, :3] / 127
    for k in range(w.shape[1]): m = M[A['_SI'][:, k]]; X += w[:, k:k + 1] * (np.einsum('nij,nj->ni', m[:, :3, :3], P) + m[:, :3, 3]); N += w[:, k:k + 1] * np.einsum('nij,nj->ni', m[:, :3, :3], n)
    return X, N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
def vue(X, N, T, a, W=420, H=420, c=(0, 1.27, 0), m=.36, rouge=1, col=(.42, .20, .16), sol=(-.6, .55, .55)):
    s, k = np.sin(a), np.cos(a); D = np.array([[k, 0, -s], [0, 1, 0], [s, 0, k]]); Y = (X - c) @ D.T; n = N @ D.T; e = W / 2 / m; S = np.c_[W / 2 + Y[:, 0] * e, H / 2 - Y[:, 1] * e, -Y[:, 2]].astype('f4'); img = np.full((H, W, 3), 225, 'u1'); env = np.zeros((H, W), 'u1'); l = np.array(sol) / np.linalg.norm(sol)
    q = L_.rend(len(X), len(T), W, H, np.ascontiguousarray(S), np.ascontiguousarray(n.astype('f4')), np.tile(np.array(col, 'f4'), (len(X), 1)), np.ascontiguousarray(T.astype('i4')), np.array([*l, 1.5, .5, rouge], 'f4'), img, env); return img, q
if __name__ == '__main__':
    opt = dict(a.split('=') for a in sys.argv[1:] if '=' in a); ar = [a for a in sys.argv[1:] if '=' not in a]; out, nom, poses, ang = ar[:4]; J = json.load(open(opt.get('J', ICI + '/../data/poses.json'))); poses = poses.split(','); ang = [float(x) for x in ang.split(',')]; c = [float(x) for x in opt.get('c', '0,1.27,0').split(',')]; m = float(opt.get('m', .36)); W = int(opt.get('W', 420)); L = []
    for f in ar[4:]:
        A, P, T = Glb(f).maille(nom); 
        for p in poses:
            M = np.array(J[p]).reshape(-1, 4, 4).transpose(0, 2, 1); X, N = peau(A, M, P); R = [vue(X, N, T, a, W, W, c, m, float(opt.get('rouge', 1))) for a in ang]; L.append(np.concatenate([r[0] for r in R], 1)); print(f.split('/')[-1], p, 'envers', [r[1] for r in R])
    Image.fromarray(np.concatenate(L)).save(out, quality=90)
