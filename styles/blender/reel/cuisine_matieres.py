"""Les surfaces de la cuisine, d'après des relevés de vraies matières (Poly Haven, CC0, miroir Hugging Face).
    python3 cuisine_matieres.py <dossier des images téléchargées> <assets/reel>
Chaque image de couleur est ramenée à la même clarté moyenne (0,20 en lumière linéaire, « x 5 » dans reel/cuisine.js) : la pièce garde ses teintes, l'image n'apporte que le détail.
Les reliefs sont recentrés : une image qui penche d'un côté assombrirait tout un mur."""
import os, subprocess, sys
import cv2
import numpy as np
from PIL import Image
U = 'https://huggingface.co/datasets/hanshuo123i/polyhaven-textures-1k/resolve/main'
# nom dans le jeu : relevé, teintes gardées (1 : chaque couleur à part ; 0 : clarté seulement, les écarts de couleur servent à trouver la peinture)
L = {'cui_vieux':('rough_wood', 1), 'cui_meuble':('wood_table_worn', 1), 'cui_dalles':('floor_tiles_02', 1), 'cui_enduit':('grey_plaster_03', 1), 'cui_ecaille':('white_rough_plaster', 0), 'cui_craquele':('peeling_painted_wall', 0), 'cui_brosse':('painted_plaster_wall', 1)}
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - .055)
def lire(T, n, s, ext='jpg'):
    f = f'{T}/{n}_{s}.{ext}'
    if not os.path.exists(f): subprocess.run(['curl', '-sfL', '--retry', '3', f'{U}/{n}/{n}_{s}_1k.{ext}', '-o', f], check=True)
    return Image.open(f)
def flou(a, r):
    """Flou qui fait le tour de l'image, comme elle se répète."""
    p = 2 * r; b = np.pad(a, p, mode='wrap'); return cv2.blur(cv2.blur(b, (2 * r + 1,) * 2), (2 * r + 1,) * 2)[p:-p, p:-p]
def efface(a, x0, y0, x1, y1, dy, bord=9):
    """Une marque trop reconnaissable, qui reviendrait à chaque répétition de l'image : on la couvre avec le bois d'à côté, pris dy points plus loin dans le fil."""
    m = np.zeros(a.shape[:2], np.float32); m[y0:y1, x0:x1] = 1; m = cv2.GaussianBlur(m, (0, 0), bord)[..., None]; return a * (1 - m) + np.roll(a, -dy, 0) * m
ENTAILLE = (652, 14, 872, 106, 132)   # rough_wood : un coup de hache en travers, tout clair
def main(T, D):
    os.makedirs(T, exist_ok=True)
    for nom, (n, teinte) in L.items():
        c = lin(np.asarray(lire(T, n, 'diff').convert('RGB')).astype(np.float32) / 255)
        if nom == 'cui_dalles':   # les joints d'un sol de ferme sont noirs de terre battue, ceux du relevé sont propres et clairs
            h = np.asarray(lire(T, n, 'disp', 'png').convert('RGBA'))[..., 0].astype(np.float32) / 255; creux = np.clip((flou(h, 9) - flou(h, 1)) / .10, 0, 1); bord = np.clip(flou(creux, 5) * 1.6, 0, 1)
            c = c * (1 - .80 * creux[..., None]) * (1 - .42 * bord[..., None] * np.array([.8, 1, 1.15], np.float32)); print('joints', round(float(creux.mean()), 3))
        if nom == 'cui_vieux': c = efface(c, *ENTAILLE)
        m = c.mean((0, 1)) if teinte else np.full(3, c.mean()); c = c / m * .20; print(nom, n, 'moyenne', m.round(3), 'écrêté', round(float((c > 1).mean()), 4))
        Image.fromarray((np.clip(srgb(np.clip(c, 0, 1)), 0, 1) * 255 + .5).astype(np.uint8)).save(f'{D}/{nom}_diff.webp', quality=82, method=6)
        r = np.asarray(lire(T, n, 'nor_gl').convert('RGB')).astype(np.float32); r[..., :2] -= r[..., :2].mean((0, 1)) - 127.5
        if nom == 'cui_vieux': r = efface(r, *ENTAILLE)
        Image.fromarray(np.clip(r + .5, 0, 255).astype(np.uint8)).save(f'{D}/{nom}_nor_gl.webp', quality=84, method=6); print('   ', *(os.path.getsize(f'{D}/{nom}_{s}.webp') // 1024 for s in ('diff', 'nor_gl')), 'Ko')
main(*sys.argv[1:3])
