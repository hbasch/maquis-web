# compose.py <habit> <dossier> : relief et ombre du jeu, coutures d'origine et plis simulés
# CREUX = 1 : le fond des plis est assombri, leur crête éclaircie ; NOIR = l'ombre la plus forte permise (le bras bouge, le dessous d'une manche n'est pas noir pour toujours) ; VERS = un autre dossier de sortie ; SANS = un masque où le relief s'efface.
import sys, os, numpy as np; from PIL import Image
hab, d = sys.argv[1:3]; SORT = os.environ.get('SORT', hab); A = os.environ.get('VERS', '/home/user/maquis-web/styles/assets/reel'); O = '/tmp/drap/origine'; import os, shutil; os.makedirs(O, exist_ok=True)
for k in 'dn':
    f = f'{O}/hab_{hab}_{k}.webp'
    if not os.path.exists(f) and os.system(f"cd /home/user/maquis-web && git show 78b0868:styles/assets/reel/hab_{hab}_{k}.webp > {f} 2>/dev/null"): os.remove(f)
f = f'{d}/relief_{SORT}.npz'
if os.path.exists(f): r = np.load(f)
else: old = np.asarray(Image.open(f'{O}/hab_{hab}_n.webp').convert('RGB').resize((2048, 2048)), 'f4') / 255 * 2 - 1; so = 1.9 * old[..., :2] / np.maximum(old[..., 2:], .3); r = dict(zone=np.zeros((2048, 2048), bool), so=so, pl=so * 0, hp=so * 0, ombre=np.ones((2048, 2048)))
if os.environ.get('SANS'):   # SANS = un masque écrit par plis_veste.py : là où la maille garde sa forme d'avant, le relief des plis n'a rien à faire
    m = np.load(os.environ['SANS'])['m'].astype('f4') / 255; r = {k: r[k] for k in r.files}; r['pl'] = r['pl'].astype('f4') * (1 - m)[..., None]; r['ombre'] = 1 - (1 - r['ombre'].astype('f4')) * (1 - .75 * m)
    if 'creux' in r: r['creux'] = r['creux'].astype('f4') * (1 - m)
z = r['zone'][..., None]; s = np.where(z, r['pl'].astype('f4') + .75 * r['hp'].astype('f4'), r['so'].astype('f4')); 
# aux aisselles le tissu se replie sur lui-même : la pente y est adoucie et bornée, sinon il en sort des griffures claires
from scipy.ndimage import gaussian_filter; f_ = np.stack([gaussian_filter(s[..., c], 5) for c in (0, 1)], -1); L = np.linalg.norm(s, axis=-1); k_ = gaussian_filter(np.clip((L - .75) / .6, 0, 1), 6)[..., None]; k_ = np.clip(k_ * 2.2, 0, 1); s = s + (f_ - s) * k_; L = np.linalg.norm(s, axis=-1, keepdims=True); s = s * np.minimum(1, (1.05 - .45 * k_) / np.maximum(L, 1e-6)); print('adouci', round(float(k_.mean()) * 100, 1), '%')
n = np.concatenate([s, np.ones_like(s[..., :1])], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
Image.fromarray(np.clip(n * 127.5 + 127.5 + .5, 0, 255).astype('u1')).save(f'{A}/hab_{SORT}_n.webp', quality=int(os.environ.get('Q', 84)), method=6)
# un trait noir au bord d'un col ou d'une poche n'est pas un creux : on referme les traits de moins d'un centimètre
D = np.asarray(Image.open(f'{O}/hab_{hab}_d.webp').convert('L'), 'f4'); from scipy.ndimage import grey_closing, grey_opening
if os.environ.get('PLAT'):   # MakeHuman a peint dans cette toile des plis et des ombres qui n'existent plus, on les lisait comme des taches : il n'en reste que les coutures et les boutons, des traits de quelques millimètres
    z1 = np.asarray(Image.fromarray(r['zone'].astype('f4')).resize(D.shape[::-1], Image.BOX)); m_ = np.median(D[z1 > .9]); th = grey_closing(D, size=5) - D; wh = D - grey_opening(D, size=5); P_ = m_ - np.minimum(np.maximum(th - 4, 0), .13 * m_) + np.minimum(np.maximum(wh - 6, 0), .5 * m_); D = D + (P_ - D) * gaussian_filter(z1, 2)
K = float(os.environ.get('CREUX', 0)); cx = np.asarray(r['creux'], 'f4') if K else None; o = np.asarray(r['ombre'], 'f4'); o = np.where(cx != 0, gaussian_filter(o, 3), o) if K else o; o = grey_closing(o, size=13); o = np.where(cx != 0, np.maximum(o, float(os.environ.get('NOIR', 0))), o) if K else o; o = np.asarray(Image.fromarray(o).resize(D.shape[::-1], Image.BOX)); D = D * (1 - .62 * (1 - o)); C = np.asarray(Image.fromarray(gaussian_filter(cx, 5)).resize(D.shape[::-1], Image.BOX)) if K else 0 * D; D = D * (1 - K * (.34 * np.maximum(C, 0) + .26 * np.minimum(C, 0))); Image.fromarray(np.clip(D + .5, 0, 255).astype('u1')).convert('RGB').save(f'{A}/hab_{SORT}_d.webp', quality=82, method=6)
print(SORT, [os.path.getsize(f'{A}/hab_{SORT}_{k}.webp') for k in 'nd'])
