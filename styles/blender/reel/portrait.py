# portrait.py <image du jeu> <sortie.webp> <graine> : la photo de famille du buffet. Une image du jeu (la mère et son fils devant un fond peint) tirée comme une épreuve d'avant-guerre :
# une pellicule qui voit mal le rouge, un virage sépia, du grain, les bords qui pâlissent et une marge blanche dentelée.
import sys, numpy as np
from PIL import Image, ImageFilter
src, out, g = sys.argv[1], sys.argv[2], int(sys.argv[3]); rng = np.random.default_rng(g); L, H = 480, 636
im = Image.open(src).convert('RGB'); w, h = im.size; r = L / H; cw = min(w, int(h * r)); im = im.crop(((w - cw) // 2, h - int(cw / r), (w + cw) // 2, h)).resize((L, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(.9)); a = np.asarray(im).astype('f4') / 255
y = a @ np.array([.16, .46, .38], 'f4'); lo, hi = np.percentile(y, [1, 99.3]); y = np.clip((y - lo) / (hi - lo), 0, 1) ** .92; y = .06 + .86 * (y * y * (3 - 2 * y) * .45 + y * .55)
u, v = np.meshgrid(np.linspace(-1, 1, L), np.linspace(-1, 1, H)); b = np.clip(np.hypot(u * .92, v * .95) - .62, 0, 1) / .7; y = y * (1 - .30 * b ** 1.6) + .06 * b
doux = lambda s: np.asarray(Image.fromarray((rng.random((H // s + 2, L // s + 2)) * 255).astype('u1')).resize((L, H), Image.BICUBIC)).astype('f4') / 255 - .5
y = np.clip(y + rng.normal(0, .022, (H, L)) + .030 * doux(3) + .035 * doux(90), 0, 1)
c = np.stack([np.interp(y, [0, .5, 1], k) for k in ((.105, .52, .90), (.070, .405, .82), (.045, .275, .66))], 2)   # du brun des ombres au crème des clairs
m = 15; e = np.minimum(np.minimum(np.arange(L)[None], L - 1 - np.arange(L)[None]), np.minimum(np.arange(H)[:, None], H - 1 - np.arange(H)[:, None])).astype('f4'); k = np.clip(e - m + .5, 0, 1)[..., None]; papier = np.array([.80, .735, .60]) * (1 + .06 * doux(40)[..., None]); c = c * k + papier * (1 - k)
Image.fromarray((np.clip(c, 0, 1) * 255).astype('u1')).save(out, quality=74, method=6); print(out, L, H, __import__('os').path.getsize(out), 'octets')
