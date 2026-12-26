"""La table et les bancs du camp, dans camp.glb.
Ôte le pain, les gobelets, le pichet, les bols et le couteau du décor de départ (reel/couvert.js pose les vrais), puis refait l'ombre des recoins sur le bois : la première avait gardé celle d'objets disparus, une bande noire en travers de chaque banc.
python3 table.py <camp.glb> [<sortie.glb>]    (une seule fois, le fichier s'en souvient)"""
import os, sys, math, numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import glb
SOURCE = sys.argv[1]; SORTIE = sys.argv[2] if len(sys.argv) > 2 else SOURCE; G = glb.Glb(SOURCE)
if G.marque('planche').get('bancs'): sys.exit('déjà fait')
def pieces(P, F):   # le numéro de la pièce d'un seul tenant, par triangle
    _, u = np.unique(np.round(P * 2000).astype(int), axis=0, return_inverse=True); u = u.ravel(); par = np.arange(u.max() + 1)
    def r(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for t in u[F]: q = [r(i) for i in t]; par[q] = min(q)
    return np.array([r(i) for i in u])[F[:, 0]]
for nom in ('brun', 'fer', 'manche', 'tole', 'terre_cuite'):
    _, P, F = G.maille(nom); L = pieces(P, F); garde = np.ones(len(F), bool)
    for l in np.unique(L):
        q = P[np.unique(F[L == l])]; a, b = q.min(0), q.max(0); c = (a + b) / 2
        if abs(c[0]) < .56 and abs(c[2]) < 1.9 and a[1] > .77 and b[1] < 1. and np.ptp(q, axis=0).max() > .05: garde[L == l] = False; print('ôté', nom, c.round(2), (b - a).round(3), (L == l).sum(), 'triangles')
    m = G._m(nom)[0]; m['primitives'][0]['indices'] = G._ajoute(F[garde].reshape(-1).astype('<u2'), 34963, 'SCALAR')
A, P, F = G.maille('planche'); N = A['NORMAL'][:, :3] / 127.; N /= np.linalg.norm(N, axis=1)[:, None]; C = A['COLOR_0'] / 255.
fixe = [n for n in G.noms() if n not in ('papier', 'linge', 'couverture', 'verre')]; V, Q, k = [], [], 0   # rien de ce qu'on pose et qu'on reprend
for n in fixe: _, p, f = G.maille(n); V.append(p); Q.append(f + k); k += len(p)
V, Q = np.concatenate(V), np.concatenate(Q); FN = np.cross(V[Q[:, 1]] - V[Q[:, 0]], V[Q[:, 2]] - V[Q[:, 0]]); arbre = BVHTree.FromPolygons([Vector(q) for q in V], [tuple(map(int, t)) for t in Q])
moi = np.where((np.abs(P[:, 0]) < 1.12) & (np.abs(P[:, 2]) < 2.05) & (P[:, 1] > .42) & (N[:, 1] > -.3))[0]
u = (np.arange(128) + .5) / 128; a = np.arange(128) * math.pi * (3 - math.sqrt(5)); h = np.stack([np.sqrt(u) * np.cos(a), np.sqrt(1 - u), np.sqrt(u) * np.sin(a)], 1)   # serrés autour de la normale : le poids est déjà dedans
avant = C[moi, 0].copy(); neuf = np.empty(len(moi))
for i, v in enumerate(moi):
    n = N[v]; t = np.cross(n, [0, 0, 1] if abs(n[2]) < .9 else [1, 0, 0]); t /= np.linalg.norm(t); d = h[:, :1] * t + h[:, 1:2] * n + h[:, 2:] * np.cross(t, n); s = 0; o = P[v] + n * .003
    for r in d:
        c = arbre.ray_cast(Vector(o), Vector(r), .5); s += c[0] is None or FN[c[2]] @ r > 0   # sorti d'une planche par l'intérieur : rien ne le cache
    neuf[i] = s / len(d)
haut = N[moi, 1] > .6; C[moi, 0] = np.where(haut, .22 + .78 * neuf, .12 + .70 * neuf)   # les chants, plus sombres : ceux d'entre deux planches ne se voient pas
print(len(moi), 'points ; dessus', avant[haut].mean().round(2), '->', C[moi, 0][haut].mean().round(2), '; chants', avant[~haut].mean().round(2), '->', C[moi, 0][~haut].mean().round(2), '; les plus sombres', np.sort(C[moi, 0])[:5].round(2))
m = G._m('planche')[0]; m['primitives'][0]['attributes']['COLOR_0'] = G._ajoute(np.round(np.clip(C, 0, 1) * 255).astype('u1'), 34962, 'VEC4', True); m['extras'] = {**m.get('extras', {}), 'bancs': 1}; G.sauve(SORTIE)   # la couleur seule change
