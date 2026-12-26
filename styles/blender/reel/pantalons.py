"""Les pantalons de MakeHuman : des jeans photographiés sous une chemise. L'ombre de son ourlet y était peinte, une bande sombre au bord net qui barrait les fesses de Paulo d'un trait noir, et le pli de l'entrejambe y était deux fois : dans l'image, puis dans la lumière du jeu.
python3 pantalons.py <hommes_jeu.glb> <hab_casualsuit02|03|05_d.webp> [sortie] : une fois par image, après plis_compose.py et avant coutures.py et froisse.py. Le haut prend le ton du reste, les creux s'éclaircissent, les coutures blanches des jeans se fondent. Dans la 02, les pulls de Marcel et d'Émile perdent aussi les taches peintes sur la poitrine et au bas."""
import sys, os, re, numpy as np; from PIL import Image, ImageDraw; from scipy.ndimage import median_filter, gaussian_filter, distance_transform_edt, label, binary_dilation
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from glb import Glb
fichier, image = sys.argv[1:3]; sortie = sys.argv[3] if len(sys.argv) > 3 else image; a = np.asarray(Image.open(image).convert('RGB'), 'f4'); W = len(a); G = Glb(fichier)
QUI = {'02': [(['Leon_bas'], 'Marcel_haut'), (['Marcel_haut'], 'Leon_bas')], '03': [(['Boby_bas', 'Weygand_bas', 'Robert_bas'], 'Susz_haut')], '05': [(['Marcel_bas', 'Inconnu_bas', 'Susz_bas'], 'Weygand_haut')]}[re.search(r'suit(\d\d)', image)[1]]   # ceux qui portent l'habit, et l'autre habit de la même image : on n'y touche pas
def pose(nom):   # les triangles d'un habit dans l'image : à quelle hauteur sous la taille est chaque point
    A, P, T = G.maille(nom); uv = A['TEXCOORD_0'] / 65535. * W; im = Image.new('F', (W, W), 9.); d = ImageDraw.Draw(im); T = T[np.ptp(uv[T], axis=1).max(1) > .3]
    for t in T: c = float(P[:, 1].max() - P[t, 1].mean()); d.polygon([tuple(map(float, uv[i])) for i in t], fill=c, outline=c)
    return np.asarray(im)
for noms, autre in QUI:
    pull = 'haut' in noms[0]; y = np.min([pose(n) for n in noms], 0); m = y < 9; loin, ou = distance_transform_edt(~m, return_indices=True); g, y = a.mean(2)[ou[0], ou[1]], y[ou[0], ou[1]]   # hors de la toile : le point le plus proche
    k = 15 * W // 1024 | 1; L = median_filter(g, k); M = np.median(L[m & (y > .30) & (y < .75)]); u = L / M
    if pull: L = gaussian_filter(L, 3 * W / 1024); u = L / M; b = u ** .30
    else:
        s = (L < .84 * M) & (y < .23) & (loin < 24); l, n = label(s); bon = np.unique(l[(y < .03) & (loin < 24)]); ombre = binary_dilation(np.isin(l, bon[bon > 0]), iterations=2 * W // 1024); f = gaussian_filter(ombre * 1., 1.2 * W / 1024)   # l'ombre de l'ourlet : tout ce qui est sombre et touche la ceinture
        b = np.where(u < 1, u ** .55, u ** .65) * (1 - f) + u ** .10 * f
    r = np.clip(g / np.maximum(L, 1), .80, 1.25); r = np.where(r > 1, 1 + (r - 1) * .6, r); neuf = M * b * r; w = (np.clip((14 - loin) / 4, 0, 1) * ~((pose(autre) < 9) & ~m))[..., None]; a = a * (1 - w) + neuf[..., None] * w
    print(os.path.basename(image), noms[0], 'ton', M, 'le haut', np.median(g[m & (y < .10)]).round(1), '->', np.median(neuf[m & (y < .10)]).round(1), 'le plus sombre', np.percentile(g[m], 1).round(1), '->', np.percentile(neuf[m], 1).round(1))
Image.fromarray(np.clip(a + .5, 0, 255).astype('u1')).save(sortie, quality=90, method=6)
