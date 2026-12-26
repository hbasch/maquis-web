# fais.py <relevés> <assets/reel> : deux terres relevées en photos (Poly Haven, CC0 : brown_mud_dry, brown_mud), pour le jeu.
import sys, numpy as np
from PIL import Image, ImageFilter
S, O = sys.argv[1:3]
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, 1) ** (1 / 2.4) - .055)
def couleur(n, k, gris, teinte):
    L = lin(np.asarray(Image.open(f'{S}/{n}.jpg').convert('RGB'), np.float32) / 255); m = L.mean(2, keepdims=True)
    return (srgb((L * (1 - gris) + m * gris) * k * np.array(teinte, np.float32)) * 255 + .5).astype(np.uint8)
def rang(h, r):   # le relief sans ses grandes ondes, puis rangé de 0 à 1 : un seuil donne alors tout droit la part couverte
    g = np.pad(h, r * 3, mode='wrap'); f = np.fft.rfft2(g); y = np.fft.fftfreq(g.shape[0])[:, None]; x = np.fft.rfftfreq(g.shape[1])[None]; b = np.fft.irfft2(f * np.exp(-2 * (np.pi * r) ** 2 * (x * x + y * y)), g.shape)[r * 3:-r * 3, r * 3:-r * 3]
    d = (h - b).ravel(); o = np.empty(d.size, np.float32); o[np.argsort(d, kind='stable')] = np.linspace(0, 1, d.size, dtype=np.float32); return (o.reshape(h.shape) * 255 + .5).astype(np.uint8)
h = np.asarray(Image.open(f'{S}/brown_mud_dry_disp.png'), np.float32); d = couleur('brown_mud_dry', .46, .38, (1.0, 1.0, 1.06)); a = np.dstack([d, rang(h, 14)])
Image.fromarray(a, 'RGBA').save(f'{O}/terre_diff.webp', quality=86, alpha_quality=70, method=6, exact=True)
Image.open(f'{S}/brown_mud_dry_nor_gl.jpg').convert('RGB').save(f'{O}/terre_nor_gl.webp', quality=86, method=6)
Image.fromarray(couleur('brown_mud', .66, .0, (1.06, .98, .86))).save(f'{O}/battue_diff.webp', quality=86, method=6)
Image.open(f'{S}/brown_mud_nor_gl.jpg').convert('RGB').save(f'{O}/battue_nor_gl.webp', quality=86, method=6)
