"""L'ombre douce des visages, recalculée avec tout ce qui les entoure : la coiffe, les cheveux, le col, les épaules. Les orbites, le dessous du nez, le cou sous le menton et le front sous le béret prennent leur ombre ; avant, elle s'arrêtait à la même valeur partout et les visages restaient plats.
Usage, après coiffes.py (se relance sans dommage) : python3 blender/reel/ombre_visage.py assets/reel/hommes_jeu.glb [homme,homme] ; pareil pour meres.glb et soldats.glb"""
import sys, os, numpy as np, bpy; from mathutils.bvhtree import BVHTree; from scipy.spatial import cKDTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import *
def ecrit(g, i, col, v):   # une colonne d'un tableau, sur place
    a = g.J['accessors'][i]; w = g.J['bufferViews'][a['bufferView']]; pas = w.get('byteStride') or np.dtype('<' + TYPES[a['componentType']]).itemsize * LARGE[a['type']]; o = w.get('byteOffset', 0) + a.get('byteOffset', 0) + col; b = np.frombuffer(bytes(v.astype('u1')), 'u1')
    for k in range(len(b)): g.B[o + k * pas] = b[k]
def cosinus(n, graine=2):   # n directions autour de +z, serrées vers le haut comme la lumière du ciel ; la même suite pour tous, tournée d'un point à l'autre
    k = np.arange(n) + .5; r = np.sqrt(k / n); t = k * 2.399963; return np.stack([r * np.cos(t), r * np.sin(t), np.sqrt(1 - r * r)], 1)
def ombre(g, n, rayons=110, loin=.32):
    A, P, F = g.maille(n + '_visage'); N = A['NORMAL'][:, :3].astype(float) / 127; N /= np.linalg.norm(N, axis=1)[:, None]; B = []
    for m, f in (('visage', 1), ('coiffe', 1), ('casque', 1), ('haut', 1), ('capote', 1), ('tablier', 1), ('foulard', 1), ('peau', 1), ('cheveux', .55), ('poil', .5)):   # des cheveux, un peu de jour passe
        if f'{n}_{m}' in g.noms() and not (m == 'coiffe' and n == 'Boby'): _, a, b = g.maille(f'{n}_{m}'); B.append((BVHTree.FromPolygons(a.tolist(), b.tolist()), f))
    u, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True); inv = inv.ravel(); M = np.zeros_like(u); np.add.at(M, inv, N); M /= np.maximum(np.linalg.norm(M, axis=1), 1e-9)[:, None]; D = cosinus(rayons); r = np.zeros(len(u)); g_ = np.random.default_rng(1).uniform(0, 6.283, len(u))
    for i, (p, z) in enumerate(zip(u, M)):
        x = np.cross(z, [0, 1, 0] if abs(z[1]) < .9 else [1, 0, 0]); x /= np.linalg.norm(x); y = np.cross(z, x); c, s = np.cos(g_[i]), np.sin(g_[i]); d = D @ np.stack([x * c + y * s, y * c - x * s, z]); o = (p + z * .0012).tolist(); v = 0
        for q in d.tolist(): v += min((1 - f * (1 - min(1, h[3] / loin) ** 2) for t, f in B for h in [t.ray_cast(o, q, loin)] if h[0] is not None), default=1)
        r[i] = v / rayons
    k = cKDTree(u); d, i = k.query(u, k=7); w = np.exp(-(d / .004) ** 2); r = (r[i] * w).sum(1) / w.sum(1); return A, P, r[inv]   # un rien fondue : pas de grain d'un point à l'autre
if __name__ == '__main__':
    import time; f = sys.argv[1]; g = Glb(f); qui = sys.argv[2].split(',') if len(sys.argv) > 2 else sorted({n[:-7] for n in g.noms() if n.endswith('_visage')})
    for n in qui: t = time.time(); A, P, r = ombre(g, n); v = np.clip(.06 + 1.04 * r, 0, 1); ecrit(g, g._m(n + '_visage')[0]['primitives'][0]['attributes']['COLOR_0'], 0, np.round(v * 255)); print(n, len(P), 'avant', A['COLOR_0'][:, 0].mean().round(), 'après', np.percentile(v * 255, [2, 10, 50, 90, 98]).round(), round(time.time() - t, 1), 's')
    g.sauve(f)
